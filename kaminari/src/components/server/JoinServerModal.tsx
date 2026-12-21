import { X } from "lucide-react"
import { useEffect, useState } from "react"
import { api } from "../../lib/api"
import { useStore } from "../../store/useStore"

const JoinServerModal = ({ onClose }: { onClose: () => void }) => {
    const [code, setCode] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const { servers, setServers, setSelectedServer } = useStore()

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose])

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
            <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">Join a Server</p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                <div>
                    <label className="text-fg-2 text-xs mb-1 block">Invite code</label>
                    <input
                        autoFocus
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                        placeholder="Paste the code here"
                        className="w-full bg-field border border-line text-fg placeholder:text-fg-muted text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand font-mono"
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
                        onClick={handleJoin}
                        disabled={!code.trim() || loading}
                        className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? "Joining..." : "Join"}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default JoinServerModal