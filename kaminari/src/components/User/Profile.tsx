import { Settings, Copy, Check, LogOut, Pencil, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../store/useAuth";
import { usePresence } from "../../store/usePresence";
import { api } from "../../lib/api";

const Avatar = ({ src, size }: { src?: string | null; size: string }) =>
    src
        ? <img src={src} alt="" className={`${size} rounded-full object-cover`} />
        : <div className={`${size} rounded-full bg-gray-600`} />

const EditProfileModal = ({ onClose }: { onClose: () => void }) => {
    const me = useAuth((s) => s.user)
    const updateUser = useAuth((s) => s.updateUser)
    const [username, setUsername] = useState(me?.username ?? "")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const changed = username.trim() !== me?.username

    const handleSave = async () => {
        const name = username.trim()
        if (!name || !changed || loading) return
        setLoading(true)
        setError("")
        try {
            const res = await api.patch("/users/me", { username: name })
            updateUser(res.data)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to save")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-96 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">Edit Profile</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col items-center gap-3">
                    <Avatar src={me?.avatar} size="w-20 h-20" />
                    <p className="text-xs text-gray-500">Avatar upload comes later</p>
                </div>

                <div className="flex flex-col gap-3">
                    <div>
                        <label className="text-gray-400 text-xs mb-1 block">Username</label>
                        <input
                            autoFocus
                            type="text"
                            value={username}
                            maxLength={32}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSave()}
                            className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                    </div>
                    <div>
                        <label className="text-gray-400 text-xs mb-1 block">Email</label>
                        <input
                            type="email"
                            value={me?.email ?? ""}
                            disabled
                            className="w-full bg-gray-800 text-gray-500 text-sm rounded-lg px-3 py-2 outline-none cursor-not-allowed"
                        />
                    </div>
                    {error && <p className="text-red-400 text-xs">{error}</p>}
                </div>

                <div className="flex flex-row gap-2 pt-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!username.trim() || !changed || loading}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? "Saving..." : "Save"}
                    </button>
                </div>
            </div>
        </div>
    )
}

const MiniProfile = () => {
    const me = useAuth((s) => s.user)
    const logout = useAuth((s) => s.logout)
    const online = usePresence((s) => (me ? s.onlineIds.includes(me.id) : false))

    const [open, setOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [copied, setCopied] = useState(false)

    if (!me) return null

    const status = online ? "Online" : "Connecting..."
    const dot = online ? "bg-green-500" : "bg-gray-500"

    const handleCopy = async () => {
        await navigator.clipboard.writeText(me.username)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }

    return (
        <>
            {editOpen && <EditProfileModal onClose={() => setEditOpen(false)} />}
            {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />}

            <div className="relative mt-auto shrink-0">
                {open && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 z-50 bg-gray-900 border border-gray-700 rounded-lg p-3 flex flex-col gap-1 shadow-xl">
                        <div className="flex flex-row items-center gap-2 pb-2 border-b border-gray-700">
                            <div className="relative shrink-0">
                                <Avatar src={me.avatar} size="w-10 h-10" />
                                <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-gray-800 ${dot}`} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">{me.username}</p>
                                <p className="text-xs text-gray-500">{status}</p>
                            </div>
                        </div>
                        <button
                            onClick={() => { setEditOpen(true); setOpen(false) }}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 text-gray-300 text-xs font-bold w-full"
                        >
                            <Pencil size={14} /> Edit Profile
                        </button>
                        <button
                            onClick={handleCopy}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 text-gray-300 text-xs font-bold w-full"
                        >
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                            {copied ? "Copied" : "Copy Username"}
                        </button>
                        <button
                            onClick={logout}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-red-500/20 text-red-400 text-xs font-bold w-full"
                        >
                            <LogOut size={14} /> Log Out
                        </button>
                    </div>
                )}
                <div
                    onClick={() => setOpen(!open)}
                    className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer"
                >
                    <div className="relative shrink-0">
                        <Avatar src={me.avatar} size="w-8 h-8" />
                        <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-gray-800 ${dot}`} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <p className="text-xs font-semibold text-white truncate">{me.username}</p>
                        <p className="text-xs text-gray-500 truncate">{status}</p>
                    </div>
                    <Settings size={14} className="text-gray-500 shrink-0" />
                </div>
            </div>
        </>
    )
}

export default MiniProfile