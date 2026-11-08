import { ChevronDown, Pencil, LogOut, Trash2, X } from "lucide-react"
import { useState } from "react"
import { useStore } from "../../store/useStore"
import { usePermissions } from "../../hooks/usePermissions"
import { api } from "../../lib/api"

type Mode = "rename" | "delete" | "leave"

const ServerModal = ({ mode, serverId, name, onClose }: {
    mode: Mode
    serverId: string
    name: string
    onClose: () => void
}) => {
    const [value, setValue] = useState(name)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const patchServer = useStore((s) => s.patchServer)
    const removeServer = useStore((s) => s.removeServer)
    const setSelectedServer = useStore((s) => s.setSelectedServer)

    const closeServer = () => {
        onClose()
        setSelectedServer(null)
        removeServer(serverId)
    }

    const run = async (action: () => Promise<void>, fallback: string) => {
        if (loading) return
        setLoading(true)
        setError("")
        try {
            await action()
        } catch (err: any) {
            setError(err.response?.data?.message ?? fallback)
            setLoading(false)
        }
    }

    const handleRename = () => {
        if (!value.trim()) return
        run(async () => {
            const res = await api.patch(`/servers/${serverId}`, { name: value.trim() })
            patchServer(res.data)
            onClose()
        }, "Failed to rename server")
    }

    const handleDelete = () => run(async () => {
        await api.delete(`/servers/${serverId}`)
        closeServer()
    }, "Failed to delete server")

    const handleLeave = () => run(async () => {
        await api.delete(`/servers/${serverId}/leave`)
        closeServer()
    }, "Failed to leave server")

    const title = mode === "rename" ? "Rename Server" : mode === "delete" ? "Delete Server" : "Leave Server"

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">{title}</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                {mode === "rename" && (
                    <div>
                        <label className="text-gray-400 text-xs mb-1 block">Server Name</label>
                        <input
                            autoFocus
                            type="text"
                            value={value}
                            maxLength={100}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleRename()}
                            className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                    </div>
                )}

                {mode === "delete" && (
                    <p className="text-gray-400 text-sm">
                        Delete <span className="text-white font-semibold">{name}</span>?
                        All channels and messages will be deleted. This cannot be undone.
                    </p>
                )}

                {mode === "leave" && (
                    <p className="text-gray-400 text-sm">
                        Leave <span className="text-white font-semibold">{name}</span>?
                        You need a new invite to join again.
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
                    {mode === "rename" ? (
                        <button
                            onClick={handleRename}
                            disabled={!value.trim() || value.trim() === name || loading}
                            className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Saving..." : "Save"}
                        </button>
                    ) : (
                        <button
                            onClick={mode === "delete" ? handleDelete : handleLeave}
                            disabled={loading}
                            className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Please wait..." : mode === "delete" ? "Delete" : "Leave"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

const ServerMenu = () => {
    const server = useStore((s) => s.selectedServer)
    const { isOwner } = usePermissions()
    const [open, setOpen] = useState(false)
    const [modal, setModal] = useState<Mode | null>(null)

    if (!server) return null

    const choose = (mode: Mode) => {
        setOpen(false)
        setModal(mode)
    }

    const itemClass = "flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-700 text-xs w-full"

    return (
        <>
            {modal && (
                <ServerModal
                    mode={modal}
                    serverId={server.id}
                    name={server.name}
                    onClose={() => setModal(null)}
                />
            )}
            {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />}

            <div className="relative w-[75%]">
                <div
                    onClick={() => setOpen(!open)}
                    className="hover:bg-gray-700 hover:cursor-pointer rounded-lg flex justify-start items-center gap-1.5 p-1.5"
                >
                    <p className="text-sm font-bold truncate flex-1">{server.name}</p>
                    <ChevronDown color="#ffffff" size={16} className="shrink-0" />
                </div>

                {open && (
                    <div className="absolute left-0 top-full mt-1 z-50 w-44 bg-gray-900 border border-gray-700 rounded-lg p-1 shadow-xl flex flex-col gap-0.5">
                        {isOwner ? (
                            <>
                                <button onClick={() => choose("rename")} className={`${itemClass} text-gray-300`}>
                                    <Pencil size={13} /> Rename server
                                </button>
                                <button onClick={() => choose("delete")} className={`${itemClass} text-red-400 hover:bg-red-500/20`}>
                                    <Trash2 size={13} /> Delete server
                                </button>
                            </>
                        ) : (
                            <button onClick={() => choose("leave")} className={`${itemClass} text-red-400 hover:bg-red-500/20`}>
                                <LogOut size={13} /> Leave server
                            </button>
                        )}
                    </div>
                )}
            </div>
        </>
    )
}

export default ServerMenu