import { X, Copy, Check } from "lucide-react"
import { useEffect, useState } from "react"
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

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose])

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

    const selectClass = "w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand cursor-pointer"

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">Invite people</p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                <p className="text-fg-2 text-sm">
                    Invite friends to <span className="text-fg font-semibold">{serverName}</span>
                </p>

                {!code ? (
                    <>
                        <div >
                            <label className="text-fg-2 text-xs mb-1 block">Expires after</label>
                            <select value={hours} onChange={(e) => setHours(Number(e.target.value))} className={selectClass}>
                                <option value={1}>1 hour</option>
                                <option value={24}>1 day</option>
                                <option value={24 * 7}>7 days</option>
                                <option value={24 * 30}>30 days</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-fg-2 text-xs mb-1 block">Max uses</label>
                            <select value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className={selectClass}>
                                <option value={0}>No limit</option>
                                <option value={1}>1 use</option>
                                <option value={5}>5 uses</option>
                                <option value={10}>10 uses</option>
                            </select>
                        </div>

                        {error && <p className="text-danger text-xs">{error}</p>}

                        <button
                            onClick={handleCreate}
                            disabled={loading}
                            className="py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50"
                        >
                            {loading ? "Creating..." : "Generate invite code"}
                        </button>
                    </>
                ) : (
                    <>
                        <div className="flex flex-row items-center gap-2 bg-field border border-line rounded-lg p-2">
                            <p className="flex-1 text-fg text-sm font-mono px-2 select-all">{code}</p>
                            <button
                                onClick={handleCopy}
                                className="flex flex-row items-center gap-1 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs transition"
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                {copied ? "Copied" : "Copy"}
                            </button>
                        </div>
                        <p className="text-xs text-fg-muted">
                            Expires {new Date(expiresAt).toLocaleString()}
                        </p>
                        <button
                            onClick={onClose}
                            className="py-2 rounded-lg bg-hover hover:bg-line text-fg text-sm transition"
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