import { X } from "lucide-react"
import { useState } from "react"
import { api } from "../../lib/api"
import { useStore } from "../../store/useStore"

const JoinServerModal = ({ onClose }: { onClose: () => void }) => {
    const [code, setCode] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const { servers, setServers, setSelectedServer } = useStore()

    const handleJoin = async () => {
        const value = code.trim()
        if (!value || loading) return
        setLoading(true)
        setError("")
        try {
            const res = await api.post(`/invites/${encodeURIComponent(value)}/join`)
            if (!servers.some((s) => s.id === res.data.id)) {
                setServers([...servers, res.data])
            }
            setSelectedServer(res.data)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to join server")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">Join a Server</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div>
                    <label className="text-gray-400 text-xs mb-1 block">Invite code</label>
                    <input
                        autoFocus
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                        placeholder="Paste the code here"
                        className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600 font-mono"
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
                        onClick={handleJoin}
                        disabled={!code.trim() || loading}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? "Joining..." : "Join"}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default JoinServerModal