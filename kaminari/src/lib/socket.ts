import { io, type Socket } from "socket.io-client"
import { getServerUrl, onServerUrlChange } from "./api"

const createSocket = (): Socket =>
    io(getServerUrl(), {
        autoConnect: false,
        auth: (cb) => cb({ token: localStorage.getItem("token") })
    })

export let socket: Socket = createSocket()

onServerUrlChange(() => {
    socket.removeAllListeners()
    socket.disconnect()
    socket = createSocket()
})
