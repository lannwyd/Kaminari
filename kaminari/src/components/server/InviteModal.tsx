import { X, Copy, Check } from "lucide-react"
import { useState } from "react"
import { api } from "../../lib/api"

interface InviteModalProps {
    serverId: string
    serverName: string
    onClose: () => void
}

const InviteModal = ({ serverId, serverName, onClose }: InviteModalProps) => {
    const [hours, setHours] = useState(24 * 7)
    const [maxUses, setMaxUses] = useState(0)
    const [code, setCode] = useState("")
    const [expiresAt, setExpiresAt] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [copied, setCopied] = useState(false)

    const handleCreate = async () => {
        if (loading) return
        setLoading(true)
        setError("")
        try {
            const res = await api.post(`/servers/${serverId}/invites`, {
                expiresInHours: hours,
                maxUses
            })
            setCode(res.data.code)
            setExpiresAt(res.data.expiresAt)
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to create invite")
        } finally {
            setLoading(false)
        }
    }

    const handleCopy = async () => {
        await navigator.clipboard.writeText(code)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }

    const selectClass =
        "w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600 cursor-pointer"

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">Invite people</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <p className="text-gray-400 text-sm">
                    Invite friends to <span className="text-white font-semibold">{serverName}</span>
                </p>

                {!code ? (
                    <>
                        <div>
                            <label className="text-gray-400 text-xs mb-1 block">Expires after</label>
                            <select value={hours} onChange={(e) => setHours(Number(e.target.value))} className={selectClass}>
                                <option value={1}>1 hour</option>
                                <option value={24}>1 day</option>
                                <option value={24 * 7}>7 days</option>
                                <option value={24 * 30}>30 days</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-gray-400 text-xs mb-1 block">Max uses</label>
                            <select value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className={selectClass}>
                                <option value={0}>No limit</option>
                                <option value={1}>1 use</option>
                                <option value={5}>5 uses</option>
                                <option value={10}>10 uses</option>
                            </select>
                        </div>

                        {error && <p className="text-red-400 text-xs">{error}</p>}

                        <button
                            onClick={handleCreate}
                            disabled={loading}
                            className="py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition disabled:opacity-50"
                        >
                            {loading ? "Creating..." : "Generate invite code"}
                        </button>
                    </>
                ) : (
                    <>
                        <div className="flex flex-row items-center gap-2 bg-gray-800 rounded-lg p-2">
                            <p className="flex-1 text-white text-sm font-mono px-2 select-all">{code}</p>
                            <button
                                onClick={handleCopy}
                                className="flex flex-row items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs transition"
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                {copied ? "Copied" : "Copy"}
                            </button>
                        </div>
                        <p className="text-xs text-gray-500">
                            Expires {new Date(expiresAt).toLocaleString()}
                        </p>
                        <button
                            onClick={onClose}
                            className="py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm transition"
                        >
                            Done
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}

export default InviteModal