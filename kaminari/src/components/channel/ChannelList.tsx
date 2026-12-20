import { UserRoundPlus, Plus, X, ScrollText, Volume2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import ChannelItem from "./ChannelItem";
import { useStore } from "../../store/useStore";
import { api, onServerUrlChange } from "../../lib/api";
import { socket } from "../../lib/socket";
import InviteModal from "../server/InviteModal";
import ServerMenu from "../server/ServerMenu";
import { useMembers } from "../../store/useMembers";
import { useVoicePresence } from "../../store/useVoicePresence";
import { useConnection } from "../../store/useConnection";
import { usePermissions } from "../../hooks/usePermissions";

interface ChannelData {
    id: string
    name: string
    type: "text" | "voice"
}

const toChannel = (c: { id: string; name: string; type: "TEXT" | "VOICE" }): ChannelData => ({
    id: c.id,
    name: c.name,
    type: c.type.toLowerCase() as "text" | "voice"
})

const CreateChannelModal = ({
    serverId,
    type,
    onClose,
    onCreated
}: {
    serverId: string
    type: "text" | "voice"
    onClose: () => void
    onCreated: (channel: ChannelData) => void
}) => {
    const [name, setName] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const handleCreate = async () => {
        if (!name.trim() || loading) return
        setLoading(true)
        setError("")
        try {
            const res = await api.post(`/servers/${serverId}/channels`, {
                name: name.trim(),
                type: type.toUpperCase()
            })
            onCreated(toChannel(res.data))
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to create channel")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">
                        Create {type === "text" ? "Text" : "Voice"} Channel
                    </p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-row items-center gap-3 bg-surface border border-line rounded-lg p-3">
                    {type === "text"
                        ? <ScrollText size={20} className="text-fg-2 shrink-0" />
                        : <Volume2 size={20} className="text-fg-2 shrink-0" />
                    }
                    <p className="text-fg-2 text-sm">{type === "text" ? "Text Channel" : "Voice Channel"}</p>
                </div>

                <div>
                    <label className="text-fg-2 text-xs mb-1 block">Channel Name</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                        placeholder={type === "text" ? "new-channel" : "General Voice"}
                        autoFocus
                        className="w-full bg-field border border-line text-fg placeholder:text-fg-muted text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    />
                    {error && <p className="text-danger text-xs mt-1">{error}</p>}
                </div>

                <div className="flex flex-row gap-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-hover hover:bg-line text-fg text-sm transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleCreate}
                        disabled={!name.trim() || loading}
                        className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? "Creating..." : "Create"}
                    </button>
                </div>
            </div>
        </div>
    )
}

const ChannelList = () => {
    const [modal, setModal] = useState<"text" | "voice" | null>(null)
    const [channels, setChannels] = useState<ChannelData[]>([])
    const [inviteOpen, setInviteOpen] = useState(false)
    const channelsRef = useRef<ChannelData[]>([])
    channelsRef.current = channels

    const selectedServer = useStore((s) => s.selectedServer)
    const setSelectedChannel = useStore((s) => s.setSelectedChannel)
    const selectedChannel = useStore((s) => s.selectedChannel)

    const { isAdmin } = usePermissions()
    const members = useMembers((s) => s.members)
    const voiceUsersMap = useVoicePresence((s) => s.channels)
    const syncVersion = useConnection((s) => s.syncVersion)
    const prevServerIdRef = useRef<string | null>(null)

    useEffect(() => {
        if (!selectedServer) return
        const loadAll = () => useMembers.getState().load(selectedServer.id)
        loadAll()
        return onServerUrlChange(loadAll)
    }, [selectedServer?.id, syncVersion])

    useEffect(() => {
        if (!selectedServer) {
            prevServerIdRef.current = null
            return
        }

        const serverChanged = prevServerIdRef.current !== selectedServer.id
        prevServerIdRef.current = selectedServer.id
        let cancelled = false

        const fetchChannels = () => {
            if (serverChanged) setChannels([])
            api.get(`/servers/${selectedServer.id}/channels`)
                .then((res) => {
                    if (cancelled) return
                    const list: ChannelData[] = res.data.map(toChannel)
                    setChannels(list)

                    const currentChannel = useStore.getState().selectedChannel
                    const stillExists = currentChannel && list.some((c) => c.id === currentChannel.id)
                    if (!stillExists) {
                        const firstText = list.find((c) => c.type === "text")
                        if (firstText) setSelectedChannel(firstText)
                    }
                })
                .catch((err) => console.error(err))
        }

        fetchChannels()
        const unsub = onServerUrlChange(fetchChannels)
        return () => {
            cancelled = true
            unsub()
        }
    }, [selectedServer?.id, syncVersion])

    useEffect(() => {
        if (!selectedServer) return
        const serverId = selectedServer.id

        const onCreated = (d: { serverId: string; channel: any }) => {
            if (d.serverId !== serverId) return
            const c = toChannel(d.channel)
            setChannels((prev) => prev.some((x) => x.id === c.id) ? prev : [...prev, c])
        }

        const onUpdated = (d: { serverId: string; channel: any }) => {
            if (d.serverId !== serverId) return
            const c = toChannel(d.channel)
            setChannels((prev) => prev.map((x) => (x.id === c.id ? { ...x, name: c.name } : x)))

            const app = useStore.getState()
            if (app.selectedChannel?.id === c.id) app.setSelectedChannel({ ...app.selectedChannel, name: c.name })
        }

        const onDeleted = (d: { serverId: string; channelId: string }) => {
            if (d.serverId !== serverId) return
            const rest = channelsRef.current.filter((x) => x.id !== d.channelId)
            setChannels(rest)

            const app = useStore.getState()
            if (app.selectedChannel?.id === d.channelId) {
                app.setSelectedChannel(rest.find((x) => x.type === "text") ?? null)
            }
            if (app.inVoiceChannel?.id === d.channelId) app.leaveVoiceChannel()
        }

        const onReordered = (d: { serverId: string; channelIds: string[] }) => {
            if (d.serverId !== serverId) return
            const rank = new Map(d.channelIds.map((cid, idx) => [cid, idx]))
            setChannels((prev) =>
                prev.slice().sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999))
            )
        }

        socket.on("channel:created", onCreated)
        socket.on("channel:updated", onUpdated)
        socket.on("channel:deleted", onDeleted)
        socket.on("channel:reordered", onReordered)

        return () => {
            socket.off("channel:created", onCreated)
            socket.off("channel:updated", onUpdated)
            socket.off("channel:deleted", onDeleted)
            socket.off("channel:reordered", onReordered)
        }
    }, [selectedServer?.id])

    const handleRenamed = (id: string, name: string) => {
        setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)))
        if (selectedChannel?.id === id) setSelectedChannel({ ...selectedChannel, name })
    }

    const handleDeleted = (id: string) => {
        const rest = channels.filter((c) => c.id !== id)
        setChannels(rest)
        if (selectedChannel?.id === id) {
            setSelectedChannel(rest.find((c) => c.type === "text") ?? null)
        }
    }

    const handleMove = async (id: string, dir: -1 | 1) => {
        if (!selectedServer) return
        const text = channels.filter((c) => c.type === "text")
        const voice = channels.filter((c) => c.type === "voice")
        const group = text.some((c) => c.id === id) ? text : voice
        const idx = group.findIndex((c) => c.id === id)
        const targetIdx = idx + dir
        if (idx < 0 || targetIdx < 0 || targetIdx >= group.length) return

        const swapped = group.slice()
        const tmp = swapped[idx]!
        swapped[idx] = swapped[targetIdx]!
        swapped[targetIdx] = tmp

        const nextAll = group === text ? [...swapped, ...voice] : [...text, ...swapped]
        setChannels(nextAll)
        try {
            await api.patch(`/servers/${selectedServer.id}/channels/reorder`, {
                channelIds: nextAll.map((c) => c.id),
            })
        } catch (err) {
            console.error(err)
        }
    }

    if (!selectedServer) return null

    const textChannels = channels.filter((c) => c.type === "text")
    const voiceChannels = channels.filter((c) => c.type === "voice")

    return (
        <>
            {modal && (
                <CreateChannelModal
                    serverId={selectedServer.id}
                    type={modal}
                    onClose={() => setModal(null)}
                    onCreated={(channel) =>
                        setChannels((prev) => prev.some((c) => c.id === channel.id) ? prev : [...prev, channel])
                    }
                />
            )}
            {inviteOpen && (
                <InviteModal
                    serverId={selectedServer.id}
                    serverName={selectedServer.name}
                    onClose={() => setInviteOpen(false)}
                />
            )}
            <div className="h-12 border-b border-line px-3 flex flex-row justify-between items-center shrink-0">
                <ServerMenu />
                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => setInviteOpen(true)}
                        title="Invite people"
                        className="p-1.5 flex justify-center items-center hover:bg-hover text-fg-2 hover:text-fg hover:cursor-pointer rounded-lg transition shrink-0"
                    >
                        <UserRoundPlus size={16} />
                    </button>
                )}
            </div>
            <div className="flex flex-col flex-1 overflow-y-auto px-2 py-3 gap-4">
                <div>
                    <div className="w-full flex flex-row items-center justify-between px-2 mb-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">Text Channels</p>
                        {isAdmin && (
                            <button
                                onClick={() => setModal("text")}
                                className="hover:text-fg hover:cursor-pointer text-fg-muted transition"
                            >
                                <Plus size={15} />
                            </button>
                        )}
                    </div>
                    {textChannels.map((channel, idx) => (
                        <ChannelItem
                            key={channel.id}
                            id={channel.id}
                            name={channel.name}
                            type="text"
                            canManage={isAdmin}
                            canMoveUp={idx > 0}
                            canMoveDown={idx < textChannels.length - 1}
                            onMove={(cid, dir) => void handleMove(cid, dir)}
                            onRenamed={handleRenamed}
                            onDeleted={handleDeleted}
                        />
                    ))}
                </div>
                <div>
                    <div className="w-full flex flex-row items-center justify-between px-2 mb-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">Voice Channels</p>
                        {isAdmin && (
                            <button
                                onClick={() => setModal("voice")}
                                className="hover:text-fg text-fg-muted transition hover:cursor-pointer"
                            >
                                <Plus size={15} />
                            </button>
                        )}
                    </div>
                    {voiceChannels.map((channel, idx) => {
                        const userIds = voiceUsersMap[channel.id] ?? []
                        const users = userIds.map((uid) => {
                            const member = members.find((m) => m.user.id === uid)
                            return {
                                id: uid,
                                username: member?.user.username ?? "User",
                                avatar: member?.user.avatar ?? null
                            }
                        })
                        return (
                            <ChannelItem
                                key={channel.id}
                                id={channel.id}
                                name={channel.name}
                                type="voice"
                                users={users}
                                canManage={isAdmin}
                                canMoveUp={idx > 0}
                                canMoveDown={idx < voiceChannels.length - 1}
                                onMove={(cid, dir) => void handleMove(cid, dir)}
                                onRenamed={handleRenamed}
                                onDeleted={handleDeleted}
                            />
                        )
                    })}
                </div>
            </div>
        </>
    )
}

export default ChannelList