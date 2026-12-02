import { useEffect } from "react"
import { socket } from "../lib/socket"
import { usePresence } from "../store/usePresence"
import { useDms, type DirectMessage } from "../store/useDms"
import { useAuth } from "../store/useAuth"
import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useMembers, type Member } from "../store/useMembers"
import { useVoicePresence } from "../store/useVoicePresence"
import { resetAllStores } from "../lib/resetStores"

export const useSocketConnection = () => {
    useEffect(() => {
        const { setOnline, markOnline, markOffline, clear } = usePresence.getState()

        const onError = (err: Error) => console.error("socket:", err.message)

        const onDm = (m: DirectMessage) => {
            const myId = useAuth.getState().user?.id
            if (myId) useDms.getState().onNewMessage(m, myId)
        }

        const onMemberJoined = (d: { serverId: string; member: Member }) =>
            useMembers.getState().addMember(d.serverId, d.member)

        const onMemberRole = (d: { serverId: string; userId: string; role: "ADMIN" | "MEMBER" }) =>
            useMembers.getState().patchRole(d.serverId, d.userId, d.role)

        const onMemberRemoved = (d: { serverId: string; userId: string }) => {
            const myId = useAuth.getState().user?.id

            // somebody else left or was kicked
            if (d.userId !== myId) {
                useMembers.getState().removeMember(d.serverId, d.userId)
                return
            }

            // it is me: close the server and remove it from the left bar
            const app = useStore.getState()
            if (app.inVoiceChannel?.serverId === d.serverId) app.leaveVoiceChannel()
            if (app.selectedServer?.id === d.serverId) app.setSelectedServer(null)
            app.removeServer(d.serverId)
        }

        const onServerUpdated = (s: { id: string; name: string; icon?: string | null; ownerId?: string }) =>
            useStore.getState().patchServer(s)

        const onServerDeleted = (d: { serverId: string }) => {
            const app = useStore.getState()
            if (app.inVoiceChannel?.serverId === d.serverId) app.leaveVoiceChannel()
            if (app.selectedServer?.id === d.serverId) app.setSelectedServer(null)
            app.removeServer(d.serverId)
        }

        const onVoiceState = (d: { serverId: string; channelId: string; userIds: string[] }) =>
            useVoicePresence.getState().setChannelUsers(d.channelId, d.userIds)

        const reloadFriends = () => { useFriends.getState().load() }

        socket.on("connect_error", onError)
        socket.on("presence:list", setOnline)
        socket.on("presence:online", markOnline)
        socket.on("presence:offline", markOffline)
        socket.on("disconnect", clear)
        socket.on("dm:new", onDm)
        socket.on("member:joined", onMemberJoined)
        socket.on("member:role", onMemberRole)
        socket.on("member:removed", onMemberRemoved)
        socket.on("server:updated", onServerUpdated)
        socket.on("server:deleted", onServerDeleted)
        socket.on("friend:request", reloadFriends)
        socket.on("friend:accepted", reloadFriends)
        socket.on("friend:removed", reloadFriends)
        socket.on("voice:state", onVoiceState)
        // reset all data only when you log out (not on a hot reload)
        const unsubscribeAuth = useAuth.subscribe((state, prev) => {
            if (prev.token && !state.token) resetAllStores()
        })
        socket.connect()

        return () => {
            socket.off("connect_error", onError)
            socket.off("presence:list", setOnline)
            socket.off("presence:online", markOnline)
            socket.off("presence:offline", markOffline)
            socket.off("disconnect", clear)
            socket.off("dm:new", onDm)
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
    }, [])
}