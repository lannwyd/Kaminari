import { useEffect, useRef, useState } from "react"
import axios from "axios"
import { socket } from "../lib/socket"
import { getServerUrl, onServerUrlChange } from "../lib/api"
import { usePresence } from "../store/usePresence"
import { useDms, type DirectMessage } from "../store/useDms"
import { useAuth } from "../store/useAuth"
import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useMembers, type Member } from "../store/useMembers"
import { useVoicePresence } from "../store/useVoicePresence"
import { useConnection } from "../store/useConnection"
import { useUnread } from "../store/useUnread"
import { ensureNotificationPermission, notifyIncomingMessage } from "../lib/notifications"
import { resetAllStores } from "../lib/resetStores"
import { applyUserUpdate } from "../lib/syncUser"

const HEALTH_TIMEOUT_MS = 3500
const DISCONNECT_GRACE_MS = 2500
const RETRY_INTERVAL_MS = 5000

export const useSocketConnection = () => {
    const [hostVersion, setHostVersion] = useState(0)
    const probeNonce = useConnection((s) => s.probeNonce)
    const needsResyncRef = useRef(false)
    const prevHostRef = useRef<string | null>(null)

    useEffect(() => {
        return onServerUrlChange(() => {
            needsResyncRef.current = true
            setHostVersion((v) => v + 1)
        })
    }, [])

    useEffect(() => {
        const activeHost = getServerUrl()
        const { setConnecting, setConnected, setOffline, setChecking, bumpSync } = useConnection.getState()
        const { setOnline, markOnline, markOffline, clear } = usePresence.getState()

        if (prevHostRef.current !== null && prevHostRef.current !== activeHost) {
            needsResyncRef.current = true
        }
        prevHostRef.current = activeHost

        setConnecting(activeHost)

        let disposed = false
        let graceTimer: ReturnType<typeof setTimeout> | null = null
        let pollTimer: ReturnType<typeof setInterval> | null = null

        const clearGrace = () => {
            if (graceTimer) {
                clearTimeout(graceTimer)
                graceTimer = null
            }
        }

        const probeHost = async () => {
            if (disposed) return
            setChecking(true)
            try {
                const res = await axios.get(`${activeHost}/health`, { timeout: HEALTH_TIMEOUT_MS })
                if (disposed) return
                if (res.data?.ok) {
                    if (!socket.connected) {
                        socket.connect()
                    }
                    setChecking(false)
                } else {
                    needsResyncRef.current = true
                    if (socket.active) socket.disconnect()
                    setOffline("Host reported unhealthy")
                }
            } catch {
                if (disposed) return
                needsResyncRef.current = true
                if (socket.active) socket.disconnect()
                setOffline("No host server is responding")
            }
        }

        const scheduleOfflineGrace = (message: string) => {
            needsResyncRef.current = true
            if (graceTimer || useConnection.getState().phase === "offline") return
            graceTimer = setTimeout(() => {
                graceTimer = null
                if (!disposed && !socket.connected) {
                    if (socket.active) socket.disconnect()
                    setOffline(message)
                }
            }, DISCONNECT_GRACE_MS)
        }

        const onConnect = () => {
            clearGrace()
            setConnected(activeHost)
            void useAuth.getState().verifySession()
            void useUnread.getState().load()
            void ensureNotificationPermission()
            if (needsResyncRef.current) {
                needsResyncRef.current = false
                bumpSync()
            }
        }

        const onError = (err: Error) => {
            console.error("socket:", err.message)
            needsResyncRef.current = true
            if (useConnection.getState().phase === "connecting") {
                setOffline("No host server is responding")
            } else {
                scheduleOfflineGrace(err.message || "Lost connection to host")
            }
        }

        const onDisconnect = (reason: string) => {
            clear()
            if (reason === "io client disconnect") return
            scheduleOfflineGrace("Disconnected from host")
        }

        const onDm = (m: DirectMessage & { senderUsername?: string }) => {
            const myId = useAuth.getState().user?.id
            if (!myId) return
            useDms.getState().onNewMessage(m, myId)

            const app = useStore.getState()
            const viewingThisDm = app.view === "dm" && app.selectedDM?.id === m.senderId
            if (m.senderId !== myId) {
                if (!viewingThisDm) {
                    useUnread.getState().incrementDm(m.senderId)
                }
                const senderName =
                    m.senderUsername ||
                    useDms.getState().conversations.find((c) => c.user.id === m.senderId)?.user.username ||
                    useFriends.getState().friends.find((f) => f.id === m.senderId)?.username ||
                    "Direct Message"
                void notifyIncomingMessage({
                    kind: "dm",
                    title: senderName,
                    body: m.content || "Sent an attachment",
                    senderId: m.senderId,
                })
            }
        }

        const onChannelActivity = (d: {
            serverId: string
            channelId: string
            userId: string
            serverName?: string
            channelName?: string
            username?: string
            preview?: string
        }) => {
            const myId = useAuth.getState().user?.id
            if (d.userId === myId) return
            const app = useStore.getState()
            const viewingThisChannel = app.view === "channel" && app.selectedChannel?.id === d.channelId
            if (!viewingThisChannel) {
                useUnread.getState().incrementChannel(d.serverId, d.channelId)
            }
            const serverName =
                d.serverName || app.servers.find((s) => s.id === d.serverId)?.name || "Kaminari"
            const channelLabel = d.channelName ? `#${d.channelName}` : "New message"
            const title = `${channelLabel} · ${serverName}`
            const body = d.username
                ? `${d.username}: ${d.preview || "Sent a message"}`
                : (d.preview || "New message received")
            void notifyIncomingMessage({
                kind: "channel",
                title,
                body,
                serverId: d.serverId,
                channelId: d.channelId,
                senderId: d.userId,
            })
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
        const onUserUpdated = (u: { id: string; username: string; avatar?: string | null }) =>
            applyUserUpdate(u)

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
        socket.on("user:updated", onUserUpdated)

        const unsubscribeAuth = useAuth.subscribe((state, prev) => {
            if (prev.token && !state.token) resetAllStores()
        })

        void probeHost()

        pollTimer = setInterval(() => {
            if (useConnection.getState().phase === "offline") {
                void probeHost()
            }
        }, RETRY_INTERVAL_MS)

        return () => {
            disposed = true
            clearGrace()
            if (pollTimer) clearInterval(pollTimer)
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
            socket.off("user:updated", onUserUpdated)
            socket.disconnect()
            unsubscribeAuth()
            clear()
        }
    }, [hostVersion])

    // Manual Retry trigger from HostWaitScreen
    useEffect(() => {
        if (probeNonce === 0) return
        const activeHost = getServerUrl()
        const { setConnected, setOffline, setChecking, bumpSync } = useConnection.getState()
        setChecking(true)
        axios
            .get(`${activeHost}/health`, { timeout: HEALTH_TIMEOUT_MS })
            .then((res) => {
                if (res.data?.ok) {
                    if (!socket.connected) {
                        socket.connect()
                    } else {
                        setConnected(activeHost)
                        bumpSync()
                    }
                    setChecking(false)
                } else {
                    setOffline("Host reported unhealthy")
                }
            })
            .catch(() => {
                setOffline("No host server is responding")
            })
    }, [probeNonce])
}
