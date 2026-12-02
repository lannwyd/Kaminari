import { Settings, Copy, Check, LogOut, Pencil, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../store/useAuth";
import { usePresence } from "../../store/usePresence";
import { useTheme, type ThemePreference } from "../../store/useTheme";
import { api } from "../../lib/api";
import Avatar from "../Avatar";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
    { value: "system", label: "System" },
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
]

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
            <div className="bg-raised border border-line rounded-xl p-6 w-96 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">Edit Profile</p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col items-center gap-3">
                    <Avatar src={me?.avatar} size="w-20 h-20" />
                    <p className="text-xs text-fg-muted">Avatar upload comes later</p>
                </div>

                <div className="flex flex-col gap-3">
                    <div>
                        <label className="text-fg-2 text-xs mb-1 block">Username</label>
                        <input
                            autoFocus
                            type="text"
                            value={username}
                            maxLength={32}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSave()}
                            className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                        />
                    </div>
                    <div>
                        <label className="text-fg-2 text-xs mb-1 block">Email</label>
                        <input
                            type="email"
                            value={me?.email ?? ""}
                            disabled
                            className="w-full bg-surface border border-line text-fg-muted text-sm rounded-lg px-3 py-2 outline-none cursor-not-allowed"
                        />
                    </div>
                    {error && <p className="text-danger text-xs">{error}</p>}
                </div>

                <div className="flex flex-row gap-2 pt-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-hover hover:bg-line text-fg text-sm transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!username.trim() || !changed || loading}
                        className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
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
    const theme = useTheme((s) => s.theme)
    const setTheme = useTheme((s) => s.setTheme)

    const [open, setOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [copied, setCopied] = useState(false)

    if (!me) return null

    const status = online ? "Online" : "Connecting..."
    const dot = online ? "bg-online" : "bg-fg-muted"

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
                    <div className="absolute bottom-full left-0 right-0 mb-2 z-50 bg-raised border border-line rounded-lg p-3 flex flex-col gap-1 shadow-xl">
                        <div className="flex flex-row items-center gap-2 pb-2 border-b border-line">
                            <div className="relative shrink-0">
                                <Avatar src={me.avatar} size="w-10 h-10" />
                                <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-raised ${dot}`} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-fg truncate">{me.username}</p>
                                <p className="text-xs text-fg-muted">{status}</p>
                            </div>
                        </div>
                        <button
                            onClick={() => { setEditOpen(true); setOpen(false) }}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs font-bold w-full"
                        >
                            <Pencil size={14} /> Edit Profile
                        </button>
                        <button
                            onClick={handleCopy}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs font-bold w-full"
                        >
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                            {copied ? "Copied" : "Copy Username"}
                        </button>
                        <div className="py-1.5 border-y border-line my-0.5 flex flex-col gap-1.5">
                            <p className="text-[11px] font-semibold text-fg-muted px-1">Theme</p>
                            <div className="grid grid-cols-3 gap-1 bg-base p-0.5 rounded-lg">
                                {THEME_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setTheme(option.value)}
                                        className={`py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                            theme === option.value
                                                ? "bg-brand text-white"
                                                : "text-fg-2 hover:text-fg hover:bg-hover"
                                        }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button
                            onClick={logout}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-danger/20 text-danger text-xs font-bold w-full"
                        >
                            <LogOut size={14} /> Log Out
                        </button>
                    </div>
                )}
                <div
                    onClick={() => setOpen(!open)}
                    className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover cursor-pointer"
                >
                    <div className="relative shrink-0">
                        <Avatar src={me.avatar} size="w-8 h-8" />
                        <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-base ${dot}`} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <p className="text-xs font-semibold text-fg truncate">{me.username}</p>
                        <p className="text-xs text-fg-muted truncate">{status}</p>
                    </div>
                    <Settings size={14} className="text-fg-muted shrink-0" />
                </div>
            </div>
        </>
    )
}

export default MiniProfile