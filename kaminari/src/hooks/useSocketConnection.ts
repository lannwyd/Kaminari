import { useEffect } from "react"
import { socket } from "../lib/socket"
import { usePresence } from "../store/usePresence"

export const useSocketConnection = () => {
    useEffect(() => {
        const { setOnline, markOnline, markOffline, clear } = usePresence.getState()
        const onError = (err: Error) => console.error("socket:", err.message)

        socket.on("connect_error", onError)
        socket.on("presence:list", setOnline)
        socket.on("presence:online", markOnline)
        socket.on("presence:offline", markOffline)
        socket.on("disconnect", clear)
        socket.connect()

        return () => {
            socket.off("connect_error", onError)
            socket.off("presence:list", setOnline)
            socket.off("presence:online", markOnline)
            socket.off("presence:offline", markOffline)
            socket.off("disconnect", clear)
            socket.disconnect()
            clear()
        }
    }, [])
}