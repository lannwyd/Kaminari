import { ScrollText, Volume2, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "../../store/useStore";
import { api } from "../../lib/api";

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
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">
                        {mode === "edit" ? "Edit Channel" : "Delete Channel"}
                    </p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                {mode === "edit" ? (
                    <div>
                        <label className="text-gray-400 text-xs mb-1 block">Channel Name</label>
                        <input
                            autoFocus
                            type="text"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSave()}
                            className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                    </div>
                ) : (
                    <p className="text-gray-400 text-sm">
                        Delete <span className="text-white font-semibold">{name}</span>?
                        All its messages will be deleted too.
                    </p>
                )}

                {error && <p className="text-red-400 text-xs">{error}</p>}

                <div className="flex flex-row gap-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm transition"
                    >
                        Cancel
                    </button>
                    {mode === "edit" ? (
                        <button
                            onClick={handleSave}
                            disabled={!value.trim() || loading}
                            className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Saving..." : "Save"}
                        </button>
                    ) : (
                        <button
                            onClick={handleDelete}
                            disabled={loading}
                            className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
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
    onRenamed: (id: string, name: string) => void
    onDeleted: (id: string) => void
}

const ChannelItem = ({ id, name, type, users = [], canManage, onRenamed, onDeleted }: ChannelItemProps) => {    const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
    const [modal, setModal] = useState<"edit" | "delete" | null>(null)
    const { setSelectedChannel, joinVoiceChannel, selectedChannel, selectedServer, inVoiceChannel } = useStore()

    const active = type === "text"
        ? selectedChannel?.id === id
        : inVoiceChannel?.id === id

    const handleRightClick = (e: React.MouseEvent) => {
        e.preventDefault()
        if (!canManage) return
        setMenu({ x: e.clientX, y: e.clientY })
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
                        className="fixed z-50 bg-gray-900 border border-gray-700 rounded-lg p-1 shadow-xl flex flex-col gap-0.5 w-48"
                        style={{ top: menu.y, left: menu.x }}
                    >
                        <button
                            onClick={() => { setModal("edit"); closeMenu() }}
                            className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-700 text-gray-300 text-xs w-full"
                        >
                            <Pencil size={13} /> Edit Channel
                        </button>
                        <button
                            onClick={() => { setModal("delete"); closeMenu() }}
                            className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-500/20 text-red-400 text-xs w-full"
                        >
                            <Trash2 size={13} /> Delete Channel
                        </button>
                    </div>
                </>
            )}

            <div onContextMenu={handleRightClick} onClick={handleClick}>
                <div className={`flex flex-row gap-2.5 items-center rounded-lg p-1 hover:bg-gray-700 cursor-pointer ${active ? "bg-gray-700" : ""}`}>
                    {type === "text"
                        ? <ScrollText size={20} color="#ffffff" />
                        : <Volume2 size={20} color="#ffffff" />
                    }
                    <p className="text-white text-sm truncate w-3/4">{name}</p>
                </div>
                {users.map((user) => (
                    <div key={user.id} className="flex flex-row gap-2 items-center pl-6 py-0.5 rounded-lg hover:bg-gray-700 cursor-pointer">
                        <div className="relative shrink-0">
                            {user.avatar
                                ? <img src={user.avatar} alt="" className="w-5 h-5 rounded-full object-cover" />
                                : <div className="w-5 h-5 rounded-full bg-gray-600 flex items-center justify-center text-[10px] text-white">
                                    {user.username.slice(0, 1).toUpperCase()}
                                  </div>
                            }
                            <div className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-green-500 border border-gray-800" />
                        </div>
                        <p className="text-xs text-gray-400 truncate">{user.username}</p>
                    </div>
                ))}
            </div>
        </>
    )
}

export default ChannelItem