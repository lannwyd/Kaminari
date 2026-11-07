import { useState, useEffect } from "react"
import { Plus, X } from "lucide-react"
import ServerItem from "./ServerItem"
import { useStore } from "../../store/useStore"
import { api } from "../../lib/api"
import JoinServerModal from "./JoinServerModal"

const CreateServerModal = ({ onClose, onJoin }: { onClose: () => void; onJoin: () => void }) => {
    const [name, setName] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const { servers, setServers, setSelectedServer } = useStore()

    const handleCreate = async () => {
        if (!name.trim() || loading) return
        setLoading(true)
        setError("")
        try {
            const res = await api.post("/servers", { name: name.trim() })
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
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">Create a Server</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col items-center gap-3">
                    <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center cursor-pointer hover:bg-gray-600 transition border-2 border-dashed border-gray-500">
                        <Plus size={24} className="text-gray-400" />
                    </div>
                    <p className="text-xs text-gray-500">Click to upload server icon</p>
                </div>

                <div>
                    <label className="text-gray-400 text-xs mb-1 block">Server Name</label>
                    <input
                        autoFocus
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                        placeholder="My awesome server"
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

                <button
                    onClick={onJoin}
                    className="text-xs text-gray-400 hover:text-white text-center transition"
                >
                    Have an invite code? Join a server
                </button>
            </div>
        </div>
    )
}

const ServerList = () => {
    const [modal, setModal] = useState<"create" | "join" | null>(null)
    const { servers, setServers, setSelectedServer, setView } = useStore()

    useEffect(() => {
        api.get("/servers")
            .then((res) => setServers(res.data))
            .catch((err) => console.error(err))
    }, [])

    return (
        <>
            {modal === "create" && (
                <CreateServerModal onClose={() => setModal(null)} onJoin={() => setModal("join")} />
            )}
            {modal === "join" && <JoinServerModal onClose={() => setModal(null)} />}

            <div className="w-16 flex flex-col items-center py-2 gap-2">
                <div
                    onClick={() => { setSelectedServer(null); setView("friends") }}
                    className="flex items-center justify-center bg-gray-700 p-1.5 rounded-xl cursor-pointer hover:bg-gray-600 transition-all hover:rounded-2xl w-11 h-11 overflow-hidden"
                >
                    <img src="/logo/kaminarilogocropped.png" alt="logo" className="w-full h-full object-cover" />
                </div>
                <div className="p-px w-[60%] bg-gray-700"></div>
                <div className="relative flex-1 overflow-hidden w-full flex flex-col items-center">
                    <div className="flex flex-col gap-2 overflow-y-scroll no-scrollbar h-full items-center w-full">
                        {servers.map((server) => (
                            <ServerItem
                                key={server.id}
                                id={server.id}
                                icon={server.icon ?? undefined}
                                name={server.name}
                            />
                        ))}
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-12 bg-linear-to-t from-gray-900 to-transparent pointer-events-none" />
                </div>
                <div className="p-px w-[60%] bg-gray-700"></div>
                <button
                    onClick={() => setModal("create")}
                    className="flex items-center justify-center bg-gray-700 hover:cursor-pointer hover:bg-green-600 p-1.5 rounded-xl transition-all hover:rounded-2xl w-11 h-11 group"
                >
                    <Plus size={20} className="text-green-400 group-hover:text-white transition" />
                </button>
            </div>
        </>
    )
}

export default ServerList