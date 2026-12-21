import { useState, useEffect, useRef } from "react"
import { Plus, X, Compass, Upload } from "lucide-react"
import ServerItem from "./ServerItem"
import { useStore } from "../../store/useStore"
import { useToast } from "../../store/useToast"
import { useConnection } from "../../store/useConnection"
import { api, isNetworkError, onServerUrlChange } from "../../lib/api"
import JoinServerModal from "./JoinServerModal"
import ImageAdjustModal from "../ImageAdjustModal"

const CreateServerModal = ({ onClose, onJoin }: { onClose: () => void; onJoin: () => void }) => {
    const [name, setName] = useState("")
    const [rawIconFile, setRawIconFile] = useState<File | null>(null)
    const [stagedIconFile, setStagedIconFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const fileRef = useRef<HTMLInputElement>(null)
    const { servers, setServers, setSelectedServer } = useStore()

    useEffect(() => {
        if (!stagedIconFile) {
            setPreviewUrl(null)
            return
        }
        const url = URL.createObjectURL(stagedIconFile)
        setPreviewUrl(url)
        return () => URL.revokeObjectURL(url)
    }, [stagedIconFile])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !rawIconFile) onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose, rawIconFile])

    const handleCreate = async () => {
        if (!name.trim() || loading) return
        setLoading(true)
        setError("")
        try {
            let iconUrl: string | null = null
            if (stagedIconFile) {
                const form = new FormData()
                form.append("file", stagedIconFile)
                const up = await api.post("/uploads?kind=icon", form, {
                    headers: { "Content-Type": "multipart/form-data" },
                })
                iconUrl = up.data.url
            }
            const res = await api.post("/servers", {
                name: name.trim(),
                ...(iconUrl ? { icon: iconUrl } : {}),
            })
            setServers([...servers, res.data])
            setSelectedServer(res.data)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to create server")
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            {rawIconFile && (
                <ImageAdjustModal
                    file={rawIconFile}
                    shape="rounded"
                    title="Adjust Server Icon"
                    confirmLabel="Use Icon"
                    onCancel={() => setRawIconFile(null)}
                    onConfirm={(edited) => {
                        setStagedIconFile(edited)
                        setRawIconFile(null)
                    }}
                />
            )}
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                    <div className="flex flex-row items-center justify-between">
                        <p className="text-fg font-semibold text-lg">Create a Server</p>
                        <button onClick={onClose} className="text-fg-muted hover:text-fg transition cursor-pointer">
                            <X size={18} />
                        </button>
                    </div>

                    <div className="flex flex-col items-center gap-2">
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0]
                                if (f) setRawIconFile(f)
                                e.target.value = ""
                            }}
                        />
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => (stagedIconFile ? setRawIconFile(stagedIconFile) : fileRef.current?.click())}
                                className="w-16 h-16 rounded-2xl border border-dashed border-line bg-field hover:bg-hover flex flex-col items-center justify-center overflow-hidden cursor-pointer transition"
                                title={stagedIconFile ? "Adjust or change icon" : "Upload server icon"}
                            >
                                {previewUrl ? (
                                    <img src={previewUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <>
                                        <Upload size={16} className="text-fg-2" />
                                        <span className="text-[10px] text-fg-muted mt-1">Icon</span>
                                    </>
                                )}
                            </button>
                            {stagedIconFile && (
                                <button
                                    type="button"
                                    onClick={() => setStagedIconFile(null)}
                                    title="Remove icon"
                                    className="absolute -top-1.5 -right-1.5 bg-raised border border-line rounded-full p-0.5 text-fg hover:text-danger cursor-pointer"
                                >
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                        {stagedIconFile && (
                            <button
                                type="button"
                                onClick={() => setRawIconFile(stagedIconFile)}
                                className="text-[11px] text-brand-text hover:underline cursor-pointer"
                            >
                                Adjust or change picture
                            </button>
                        )}
                    </div>

                <div>
                    <label className="text-fg-2 text-xs mb-1 block">Server Name</label>
                    <input
                        autoFocus
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && void handleCreate()}
                        placeholder="My awesome server"
                        className="w-full bg-field border border-line text-fg placeholder:text-fg-muted text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    />
                    {error && <p className="text-danger text-xs mt-1">{error}</p>}
                </div>

                <div className="flex flex-row gap-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-hover hover:bg-line text-fg text-sm transition cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => void handleCreate()}
                        disabled={!name.trim() || loading}
                        className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? "Creating..." : "Create"}
                    </button>
                </div>

                <button
                    onClick={onJoin}
                    className="text-xs text-fg-2 hover:text-fg text-center transition cursor-pointer"
                >
                    Have an invite code? Join a server
                </button>
            </div>
        </div>
        </>
    )
}

const ServerList = () => {
    const [modal, setModal] = useState<"create" | "join" | null>(null)
    const { servers, setServers, setSelectedServer, setView } = useStore()
    const syncVersion = useConnection((s) => s.syncVersion)

    useEffect(() => {
        const loadServers = () => {
            api.get("/servers")
                .then((res) => {
                    const list = Array.isArray(res.data) ? res.data : []
                    setServers(list)
                    const current = useStore.getState().selectedServer
                    if (current) {
                        const refreshed = list.find((s: { id: string }) => s.id === current.id)
                        if (refreshed) {
                            useStore.getState().patchServer(refreshed)
                        } else {
                            useStore.getState().setSelectedServer(null)
                        }
                    }
                })
                .catch((err: any) => {
                    console.error(err)
                    if (!isNetworkError(err)) {
                        useToast.getState().error(err.response?.data?.message ?? "Failed to load servers")
                    }
                })
        }
        loadServers()
        return onServerUrlChange(loadServers)
    }, [syncVersion])

    return (
        <>
            {modal === "create" && (
                <CreateServerModal onClose={() => setModal(null)} onJoin={() => setModal("join")} />
            )}
            {modal === "join" && <JoinServerModal onClose={() => setModal(null)} />}

            <div className="w-16 bg-base border-r border-line flex flex-col items-center py-3 gap-2 shrink-0">
                <div
                    onClick={() => { setSelectedServer(null); setView("friends") }}
                    className="flex items-center justify-center bg-raised border border-line rounded-xl cursor-pointer hover:border-brand/50 transition-all hover:rounded-2xl w-11 h-11 overflow-hidden"
                    title="Friends & Direct Messages"
                >
                    <img src="/logo/kaminarilogocropped.png" alt="Kaminari" className="w-full h-full object-cover" />
                </div>
                <div className="w-7 h-px bg-line my-0.5" />
                <div className="relative flex-1 overflow-hidden w-full flex flex-col items-center">
                    <div className="flex flex-col gap-2 overflow-y-scroll no-scrollbar h-full items-center w-full py-0.5">
                        {servers.map((server) => (
                            <ServerItem
                                key={server.id}
                                id={server.id}
                                icon={server.icon ?? undefined}
                                name={server.name}
                            />
                        ))}
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-10 bg-linear-to-t from-base to-transparent pointer-events-none" />
                </div>
                <div className="w-7 h-px bg-line my-0.5" />
                <button
                    onClick={() => setModal("create")}
                    title="Create a server"
                    className="flex items-center justify-center bg-field border border-line hover:cursor-pointer hover:bg-online hover:border-online p-1.5 rounded-xl transition-all w-11 h-11 group"
                >
                    <Plus size={19} className="text-online group-hover:text-white transition" />
                </button>
                <button
                    onClick={() => setModal("join")}
                    title="Join server by invite"
                    className="flex items-center justify-center bg-field border border-line hover:cursor-pointer hover:bg-brand hover:border-brand p-1.5 rounded-xl transition-all w-11 h-11 group"
                >
                    <Compass size={18} className="text-fg-2 group-hover:text-white transition" />
                </button>
            </div>
        </>
    )
}

export default ServerList
