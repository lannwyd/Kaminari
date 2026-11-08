import { useEffect } from "react"
import { socket } from "../lib/socket"
import { usePresence } from "../store/usePresence"
import { useDms, type DirectMessage } from "../store/useDms"
import { useAuth } from "../store/useAuth"
import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useMembers, type Member } from "../store/useMembers"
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

            if (d.userId !== myId) {
                useMembers.getState().removeMember(d.serverId, d.userId)
                return
            }

            const app = useStore.getState()
            if (app.selectedServer?.id === d.serverId) app.setSelectedServer(null)
            app.removeServer(d.serverId)
        }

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
        socket.on("friend:request", reloadFriends)
        socket.on("friend:accepted", reloadFriends)
        socket.on("friend:removed", reloadFriends)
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
            socket.off("friend:request", reloadFriends)
            socket.off("friend:accepted", reloadFriends)
            socket.off("friend:removed", reloadFriends)
            socket.disconnect()
            resetAllStores()
        }
    }, [])
}