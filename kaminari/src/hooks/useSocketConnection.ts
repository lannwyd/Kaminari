import { useEffect } from "react"
import { socket } from "../lib/socket"
import { usePresence } from "../store/usePresence"
import { useDms, type DirectMessage } from "../store/useDms"
import { useAuth } from "../store/useAuth"
import { resetAllStores } from "../lib/resetStores"

export const useSocketConnection = () => {
    useEffect(() => {
        const { setOnline, markOnline, markOffline, clear } = usePresence.getState()

        const onError = (err: Error) => console.error("socket:", err.message)

        const onDm = (m: DirectMessage) => {
            const myId = useAuth.getState().user?.id
            if (myId) useDms.getState().onNewMessage(m, myId)
        }

        socket.on("connect_error", onError)
        socket.on("presence:list", setOnline)
        socket.on("presence:online", markOnline)
        socket.on("presence:offline", markOffline)
        socket.on("disconnect", clear)
        socket.on("dm:new", onDm)
        socket.connect()

        return () => {
            socket.off("connect_error", onError)
            socket.off("presence:list", setOnline)
            socket.off("presence:online", markOnline)
            socket.off("presence:offline", markOffline)
            socket.off("disconnect", clear)
            socket.off("dm:new", onDm)
            socket.disconnect()
            resetAllStores()
        }
    }, [])
}