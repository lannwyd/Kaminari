import { ChevronDown, Pencil, LogOut, Trash2, X, Settings, Bell, BellOff } from "lucide-react"
import { useState } from "react"
import { useStore } from "../../store/useStore"
import { usePermissions } from "../../hooks/usePermissions"
import { useNotificationSettings } from "../../store/useNotificationSettings"
import { api } from "../../lib/api"
import ServerSettingsModal from "./ServerSettingsModal"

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
            <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">{title}</p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                {mode === "rename" && (
                    <div>
                        <label className="text-fg-2 text-xs mb-1 block">Server Name</label>
                        <input
                            autoFocus
                            type="text"
                            value={value}
                            maxLength={100}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleRename()}
                            className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                        />
                    </div>
                )}

                {mode === "delete" && (
                    <p className="text-fg-2 text-sm">
                        Delete <span className="text-fg font-semibold">{name}</span>?
                        All channels and messages will be deleted. This cannot be undone.
                    </p>
                )}

                {mode === "leave" && (
                    <p className="text-fg-2 text-sm">
                        Leave <span className="text-fg font-semibold">{name}</span>?
                        You need a new invite to join again.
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
                    {mode === "rename" ? (
                        <button
                            onClick={handleRename}
                            disabled={!value.trim() || value.trim() === name || loading}
                            className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Saving..." : "Save"}
                        </button>
                    ) : (
                        <button
                            onClick={mode === "delete" ? handleDelete : handleLeave}
                            disabled={loading}
                            className="flex-1 py-2 rounded-lg bg-danger hover:opacity-90 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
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
    const { isOwner, isAdmin } = usePermissions()
    const isMuted = useNotificationSettings((s) => (server ? s.mutedServers.includes(server.id) : false))
    const toggleServerMute = useNotificationSettings((s) => s.toggleServerMute)
    const [open, setOpen] = useState(false)
    const [modal, setModal] = useState<Mode | null>(null)
    const [settingsOpen, setSettingsOpen] = useState(false)

    if (!server) return null

    const choose = (mode: Mode) => {
        setOpen(false)
        setModal(mode)
    }

    const itemClass = "flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-hover text-xs w-full"

    return (
        <>
            {settingsOpen && (
                <ServerSettingsModal
                    serverId={server.id}
                    isOwner={isOwner}
                    onClose={() => setSettingsOpen(false)}
                />
            )}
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
                    className="hover:bg-hover hover:cursor-pointer rounded-lg flex justify-start items-center gap-1.5 p-1.5"
                >
                    <p className="text-sm font-bold text-fg truncate flex-1">{server.name}</p>
                    {isMuted && <BellOff size={13} className="shrink-0 text-fg-muted" />}
                    <ChevronDown size={16} className="shrink-0 text-fg-2" />
                </div>

                {open && (
                    <div className="absolute left-0 top-full mt-1 z-50 w-44 bg-raised border border-line rounded-lg p-1 shadow-xl flex flex-col gap-0.5">
                        <button
                            onClick={() => { toggleServerMute(server.id); setOpen(false) }}
                            className={`${itemClass} text-fg-2 hover:text-fg cursor-pointer`}
                        >
                            {isMuted ? <Bell size={13} /> : <BellOff size={13} />}
                            {isMuted ? "Unmute server" : "Mute server"}
                        </button>
                        {isAdmin && (
                            <button
                                onClick={() => { setOpen(false); setSettingsOpen(true) }}
                                className={`${itemClass} text-fg-2 hover:text-fg`}
                            >
                                <Settings size={13} /> Server settings
                            </button>
                        )}
                        {isOwner ? (
                            <>
                                <button onClick={() => choose("rename")} className={`${itemClass} text-fg-2 hover:text-fg`}>
                                    <Pencil size={13} /> Rename server
                                </button>
                                <button onClick={() => choose("delete")} className={`${itemClass} text-danger hover:bg-danger/20`}>
                                    <Trash2 size={13} /> Delete server
                                </button>
                            </>
                        ) : (
                            <button onClick={() => choose("leave")} className={`${itemClass} text-danger hover:bg-danger/20`}>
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