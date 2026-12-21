import { Hash, Volume2, Pencil, Trash2, X, ArrowUp, ArrowDown, Bell, BellOff } from "lucide-react";
import { useState } from "react";
import { useStore } from "../../store/useStore";
import { useUnread } from "../../store/useUnread";
import { useNotificationSettings } from "../../store/useNotificationSettings";
import { api, resolveAssetUrl } from "../../lib/api";

interface ChannelModalProps {
    mode: "edit" | "delete"
    id: string
    name: string
    onClose: () => void
    onRenamed: (id: string, name: string) => void
    onDeleted: (id: string) => void
}

const ChannelModal = ({ mode, id, name, onClose, onRenamed, onDeleted }: ChannelModalProps) => {
    const [value, setValue] = useState(name)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSave = async () => {
        if (!value.trim() || loading) return
        setLoading(true)
        setError("")
        try {
            const res = await api.patch(`/channels/${id}`, { name: value.trim() })
            onRenamed(id, res.data.name)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to rename channel")
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        if (loading) return
        setLoading(true)
        setError("")
        try {
            await api.delete(`/channels/${id}`)
            onDeleted(id)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to delete channel")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">
                        {mode === "edit" ? "Edit Channel" : "Delete Channel"}
                    </p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                {mode === "edit" ? (
                    <div>
                        <label className="text-fg-2 text-xs mb-1 block">Channel Name</label>
                        <input
                            autoFocus
                            type="text"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSave()}
                            className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                        />
                    </div>
                ) : (
                    <p className="text-fg-2 text-sm">
                        Delete <span className="text-fg font-semibold">{name}</span>?
                        All its messages will be deleted too.
                    </p>
                )}

                {error && <p className="text-danger text-xs">{error}</p>}

                <div className="flex flex-row gap-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-hover hover:bg-line text-fg text-sm transition"
                    >
                        Cancel
                    </button>
                    {mode === "edit" ? (
                        <button
                            onClick={handleSave}
                            disabled={!value.trim() || loading}
                            className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Saving..." : "Save"}
                        </button>
                    ) : (
                        <button
                            onClick={handleDelete}
                            disabled={loading}
                            className="flex-1 py-2 rounded-lg bg-danger hover:opacity-90 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Deleting..." : "Delete"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export interface VoiceUser {
    id: string
    username: string
    avatar?: string | null
}

interface ChannelItemProps {
    id: string
    name: string
    type: "text" | "voice"
    users?: VoiceUser[]
    canManage: boolean
    canMoveUp?: boolean
    canMoveDown?: boolean
    onMove?: (id: string, dir: -1 | 1) => void
    onRenamed: (id: string, name: string) => void
    onDeleted: (id: string) => void
}

const ChannelItem = ({
    id,
    name,
    type,
    users = [],
    canManage,
    canMoveUp,
    canMoveDown,
    onMove,
    onRenamed,
    onDeleted,
}: ChannelItemProps) => {
    const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
    const [modal, setModal] = useState<"edit" | "delete" | null>(null)
    const { setSelectedChannel, joinVoiceChannel, selectedChannel, selectedServer, inVoiceChannel, view } = useStore()
    const unreadCount = useUnread((s) => (type === "text" ? s.channels[id]?.count ?? 0 : 0))
    const isChannelMuted = useNotificationSettings((s) => s.mutedChannels.includes(id))
    const isServerMuted = useNotificationSettings((s) =>
        selectedServer?.id ? s.mutedServers.includes(selectedServer.id) : false
    )
    const toggleChannelMute = useNotificationSettings((s) => s.toggleChannelMute)

    const active = type === "text"
        ? view === "channel" && selectedChannel?.id === id
        : inVoiceChannel?.id === id

    const handleRightClick = (e: React.MouseEvent) => {
        if (type !== "text" && !canManage) return
        e.preventDefault()
        const menuWidth = 192
        const menuHeight = canManage ? 190 : 48
        const x = Math.min(e.clientX, window.innerWidth - menuWidth - 8)
        const y = Math.min(e.clientY, window.innerHeight - menuHeight - 8)
        setMenu({ x: Math.max(8, x), y: Math.max(8, y) })
    }

    const handleClick = () => {
        if (type === "text") {
            setSelectedChannel({ id, name, type, ...(selectedServer?.id ? { serverId: selectedServer.id } : {}) })
        } else {
            joinVoiceChannel({ id, name, type, ...(selectedServer?.id ? { serverId: selectedServer.id } : {}) })
        }
    }

    const closeMenu = () => setMenu(null)

    return (
        <>
            {modal && (
                <ChannelModal
                    mode={modal}
                    id={id}
                    name={name}
                    onClose={() => setModal(null)}
                    onRenamed={onRenamed}
                    onDeleted={onDeleted}
                />
            )}

            {menu && (
                <>
                    <div className="fixed inset-0 z-40" onClick={closeMenu} />
                    <div
                        className="fixed z-50 bg-raised border border-line rounded-lg p-1 shadow-xl flex flex-col gap-0.5 w-48"
                        style={{ top: menu.y, left: menu.x }}
                    >
                        {type === "text" && (
                            <button
                                onClick={() => { toggleChannelMute(id); closeMenu() }}
                                className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs w-full cursor-pointer"
                            >
                                {isChannelMuted ? <Bell size={13} /> : <BellOff size={13} />}
                                {isChannelMuted ? "Unmute Channel" : "Mute Channel"}
                            </button>
                        )}
                        {canManage && (
                            <>
                                <button
                                    onClick={() => { setModal("edit"); closeMenu() }}
                                    className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs w-full cursor-pointer"
                                >
                                    <Pencil size={13} /> Edit Channel
                                </button>
                                {canMoveUp && onMove && (
                                    <button
                                        onClick={() => { onMove(id, -1); closeMenu() }}
                                        className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs w-full cursor-pointer"
                                    >
                                        <ArrowUp size={13} /> Move Up
                                    </button>
                                )}
                                {canMoveDown && onMove && (
                                    <button
                                        onClick={() => { onMove(id, 1); closeMenu() }}
                                        className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs w-full cursor-pointer"
                                    >
                                        <ArrowDown size={13} /> Move Down
                                    </button>
                                )}
                                <button
                                    onClick={() => { setModal("delete"); closeMenu() }}
                                    className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-danger/20 text-danger text-xs w-full cursor-pointer"
                                >
                                    <Trash2 size={13} /> Delete Channel
                                </button>
                            </>
                        )}
                    </div>
                </>
            )}

            <div onContextMenu={handleRightClick} onClick={handleClick}>
                <div className={`flex flex-row gap-2 items-center rounded-md px-2 py-1.5 cursor-pointer transition ${active ? "bg-brand-soft text-fg" : "text-fg-2 hover:bg-hover hover:text-fg"}`}>
                    {type === "text"
                        ? <Hash size={16} className={active ? "text-brand-text shrink-0" : "text-fg-muted shrink-0"} />
                        : <Volume2 size={16} className={active ? "text-brand-text shrink-0" : "text-fg-muted shrink-0"} />
                    }
                    <p className={`text-[13px] truncate flex-1 ${active ? "font-semibold text-fg" : unreadCount > 0 ? "text-fg font-semibold" : "font-medium"}`}>{name}</p>
                    {type === "text" && (isChannelMuted || isServerMuted) && (
                        <BellOff size={12} className="text-fg-muted shrink-0" />
                    )}
                    {unreadCount > 0 && !active && (
                        <span className="bg-danger text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none shrink-0">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </div>
                {users.map((user) => (
                    <div key={user.id} className="flex flex-row gap-2 items-center pl-6 py-0.5 rounded-lg hover:bg-hover cursor-pointer">
                        <div className="relative shrink-0">
                            {resolveAssetUrl(user.avatar)
                                ? <img src={resolveAssetUrl(user.avatar)} alt="" className="w-5 h-5 rounded-full object-cover" />
                                : <div className="w-5 h-5 rounded-full bg-hover flex items-center justify-center text-[10px] text-fg">
                                    {user.username.slice(0, 1).toUpperCase()}
                                  </div>
                            }
                            <div className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-online border border-base" />
                        </div>
                        <p className="text-xs text-fg-2 truncate">{user.username}</p>
                    </div>
                ))}
            </div>
        </>
    )
}

export default ChannelItem