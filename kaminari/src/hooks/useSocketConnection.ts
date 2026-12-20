import { useEffect, useState } from "react"
import { socket } from "../lib/socket"
import { onServerUrlChange } from "../lib/api"
import { usePresence } from "../store/usePresence"
import { useDms, type DirectMessage } from "../store/useDms"
import { useAuth } from "../store/useAuth"
import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useMembers, type Member } from "../store/useMembers"
import { useVoicePresence } from "../store/useVoicePresence"
import { useConnection } from "../store/useConnection"
import { useUnread } from "../store/useUnread"
import { notifyIfBackground } from "../lib/notifications"
import { resetAllStores } from "../lib/resetStores"

export const useSocketConnection = () => {
    const [hostVersion, setHostVersion] = useState(0)

    useEffect(() => {
        return onServerUrlChange(() => setHostVersion((v) => v + 1))
    }, [])

    useEffect(() => {
        useAuth.getState().verifySession()
    }, [hostVersion])

    useEffect(() => {
        const { setOnline, markOnline, markOffline, clear } = usePresence.getState()
        const { setConnected, setDisconnected } = useConnection.getState()

        setDisconnected(true, "")

        const onConnect = () => {
            setConnected()
            void useUnread.getState().load()
        }
        const onError = (err: Error) => {
            console.error("socket:", err.message)
            setDisconnected(true, err.message || "Connection error")
        }
        const onDisconnect = (reason: string) => {
            clear()
            if (reason === "io client disconnect") return
            setDisconnected(true, "Disconnected from host")
        }

        const onDm = (m: DirectMessage) => {
            const myId = useAuth.getState().user?.id
            if (!myId) return
            useDms.getState().onNewMessage(m, myId)

            const app = useStore.getState()
            const viewingThisDm = app.view === "dm" && app.selectedDM?.id === m.senderId
            if (m.senderId !== myId && !viewingThisDm) {
                useUnread.getState().incrementDm(m.senderId)
                const senderName =
                    useDms.getState().conversations.find((c) => c.user.id === m.senderId)?.user.username ??
                    "Direct Message"
                void notifyIfBackground(senderName, m.content || "Sent an attachment")
            }
        }

        const onChannelActivity = (d: { serverId: string; channelId: string; userId: string }) => {
            const myId = useAuth.getState().user?.id
            if (d.userId === myId) return
            const app = useStore.getState()
            const viewingThisChannel = app.view === "channel" && app.selectedChannel?.id === d.channelId
            if (!viewingThisChannel) {
                useUnread.getState().incrementChannel(d.serverId, d.channelId)
            }
        }

        const onMemberJoined = (d: { serverId: string; member: Member }) =>
            useMembers.getState().addMember(d.serverId, d.member)

        const onMemberRole = (d: { serverId: string; userId: string; role: "ADMIN" | "MEMBER" }) =>
            useMembers.getState().patchRole(d.serverId, d.userId, d.role)

        const onMemberRemoved = (d: { serverId: string; userId: string }) => {
            const myId = useAuth.getState().user?.id

            if (d.userId !== myId) {
                useMembers.getState().removeMember(d.serverId, d.userId)
                return
            }

            const app = useStore.getState()
            if (app.inVoiceChannel?.serverId === d.serverId) app.leaveVoiceChannel()
            if (app.selectedServer?.id === d.serverId) app.setSelectedServer(null)
            app.removeServer(d.serverId)
            useUnread.getState().clearServer(d.serverId)
        }

        const onServerUpdated = (s: { id: string; name: string; icon?: string | null; ownerId?: string }) =>
            useStore.getState().patchServer(s)

        const onServerDeleted = (d: { serverId: string }) => {
            const app = useStore.getState()
            if (app.inVoiceChannel?.serverId === d.serverId) app.leaveVoiceChannel()
            if (app.selectedServer?.id === d.serverId) app.setSelectedServer(null)
            app.removeServer(d.serverId)
            useUnread.getState().clearServer(d.serverId)
        }

        const onVoiceState = (d: { serverId: string; channelId: string; userIds: string[] }) =>
            useVoicePresence.getState().setChannelUsers(d.channelId, d.userIds)

        const reloadFriends = () => { void useFriends.getState().load() }

        socket.on("connect", onConnect)
        socket.on("connect_error", onError)
        socket.on("presence:list", setOnline)
        socket.on("presence:online", markOnline)
        socket.on("presence:offline", markOffline)
        socket.on("disconnect", onDisconnect)
        socket.on("dm:new", onDm)
        socket.on("channel:activity", onChannelActivity)
        socket.on("member:joined", onMemberJoined)
        socket.on("member:role", onMemberRole)
        socket.on("member:removed", onMemberRemoved)
        socket.on("server:updated", onServerUpdated)
        socket.on("server:deleted", onServerDeleted)
        socket.on("friend:request", reloadFriends)
        socket.on("friend:accepted", reloadFriends)
        socket.on("friend:removed", reloadFriends)
        socket.on("voice:state", onVoiceState)

        const unsubscribeAuth = useAuth.subscribe((state, prev) => {
            if (prev.token && !state.token) resetAllStores()
        })
        socket.connect()

        return () => {
            socket.off("connect", onConnect)
            socket.off("connect_error", onError)
            socket.off("presence:list", setOnline)
            socket.off("presence:online", markOnline)
            socket.off("presence:offline", markOffline)
            socket.off("disconnect", onDisconnect)
            socket.off("dm:new", onDm)
            socket.off("channel:activity", onChannelActivity)
            socket.off("member:joined", onMemberJoined)
            socket.off("member:role", onMemberRole)
            socket.off("member:removed", onMemberRemoved)
            socket.off("server:updated", onServerUpdated)
            socket.off("server:deleted", onServerDeleted)
            socket.off("friend:request", reloadFriends)
            socket.off("friend:accepted", reloadFriends)
            socket.off("friend:removed", reloadFriends)
            socket.off("voice:state", onVoiceState)
            socket.disconnect()
            unsubscribeAuth()
            clear()
        }
    }, [hostVersion])
}
