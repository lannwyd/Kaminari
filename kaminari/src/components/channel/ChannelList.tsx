import { UserRoundPlus, Plus, X, ScrollText, Volume2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import ChannelItem from "./ChannelItem";
import { useStore } from "../../store/useStore";
import { api } from "../../lib/api";
import { socket } from "../../lib/socket";
import InviteModal from "../server/InviteModal";
import ServerMenu from "../server/ServerMenu";
import { useMembers } from "../../store/useMembers";
import { useVoicePresence } from "../../store/useVoicePresence";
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
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">
                        Create {type === "text" ? "Text" : "Voice"} Channel
                    </p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-row items-center gap-3 bg-gray-800 rounded-lg p-3">
                    {type === "text"
                        ? <ScrollText size={20} className="text-gray-400 shrink-0" />
                        : <Volume2 size={20} className="text-gray-400 shrink-0" />
                    }
                    <p className="text-gray-400 text-sm">{type === "text" ? "Text Channel" : "Voice Channel"}</p>
                </div>

                <div>
                    <label className="text-gray-400 text-xs mb-1 block">Channel Name</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                        placeholder={type === "text" ? "new-channel" : "General Voice"}
                        autoFocus
                        className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                    {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
                </div>

                <div className="flex flex-row gap-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleCreate}
                        disabled={!name.trim() || loading}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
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

    useEffect(() => {
        if (selectedServer) useMembers.getState().load(selectedServer.id)
    }, [selectedServer?.id])

    useEffect(() => {
        if (!selectedServer) return

        let cancelled = false
        setChannels([])

        api.get(`/servers/${selectedServer.id}/channels`)
            .then((res) => {
                if (cancelled) return
                const list: ChannelData[] = res.data.map(toChannel)
                setChannels(list)

                const firstText = list.find((c) => c.type === "text")
                if (firstText) setSelectedChannel(firstText)
            })
            .catch((err) => console.error(err))

        return () => { cancelled = true }
    }, [selectedServer?.id])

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

        socket.on("channel:created", onCreated)
        socket.on("channel:updated", onUpdated)
        socket.on("channel:deleted", onDeleted)

        return () => {
            socket.off("channel:created", onCreated)
            socket.off("channel:updated", onUpdated)
            socket.off("channel:deleted", onDeleted)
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
            <div className="w-full flex flex-row justify-between items-center">
                <ServerMenu />
                {isAdmin && (
                    <div
                        onClick={() => setInviteOpen(true)}
                        title="Invite people"
                        className="p-2.5 flex justify-center items-center hover:bg-gray-700 hover:cursor-pointer rounded-xl"
                    >
                        <UserRoundPlus color="#ffffff" />
                    </div>
                )}
            </div>
            <div className="p-px w-[60%] bg-gray-700 my-2 self-center"></div>
            <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
                <div>
                    <div className="w-full flex flex-row justify-between p-2">
                        <p className="text-sm">Text channels</p>
                        {isAdmin && (
                            <button
                                onClick={() => setModal("text")}
                                className="hover:text-white hover:cursor-pointer text-gray-400 transition"
                            >
                                <Plus size={18} />
                            </button>
                        )}
                    </div>
                    {textChannels.map((channel) => (
                        <ChannelItem
                            key={channel.id}
                            id={channel.id}
                            name={channel.name}
                            type="text"
                            canManage={isAdmin}
                            onRenamed={handleRenamed}
                            onDeleted={handleDeleted}
                        />
                    ))}
                </div>
                <div className="mt-4">
                    <div className="w-full flex flex-row justify-between p-2">
                        <p className="text-sm">Voice channels</p>
                        {isAdmin && (
                            <button
                                onClick={() => setModal("voice")}
                                className="hover:text-white text-gray-400 transition hover:cursor-pointer"
                            >
                                <Plus size={18} />
                            </button>
                        )}
                    </div>
                    {voiceChannels.map((channel) => {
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