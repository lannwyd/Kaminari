import { useEffect } from "react"
import { socket } from "../lib/socket"

export const useSocketConnection = () => {
    useEffect(() => {
        const onError = (err: Error) => console.error("socket:", err.message)

        socket.on("connect_error", onError)
        socket.connect()

        return () => {
            socket.off("connect_error", onError)
            socket.disconnect()
        }
    }, [])
}