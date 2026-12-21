import { Settings, Copy, Check, LogOut, Pencil, Radio, Bell, BellOff } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../store/useAuth";
import { usePresence } from "../../store/usePresence";
import { useConnection } from "../../store/useConnection";
import { useTheme, type ThemePreference } from "../../store/useTheme";
import { useNotificationSettings } from "../../store/useNotificationSettings";
import Avatar from "../Avatar";
import SettingsModal, { type SettingsTab } from "./SettingsModal";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
    { value: "system", label: "System" },
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
]

const MiniProfile = () => {
    const me = useAuth((s) => s.user)
    const logout = useAuth((s) => s.logout)
    const online = usePresence((s) => (me ? s.onlineIds.includes(me.id) : false))
    const connected = useConnection((s) => s.connected)
    const phase = useConnection((s) => s.phase)
    const theme = useTheme((s) => s.theme)
    const setTheme = useTheme((s) => s.setTheme)
    const muteAll = useNotificationSettings((s) => s.muteAll)
    const toggleMuteAll = useNotificationSettings((s) => s.toggleMuteAll)

    const [open, setOpen] = useState(false)
    const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null)
    const [copied, setCopied] = useState(false)

    if (!me) return null

    const isOnline = online || connected
    const status = isOnline ? "Online" : phase === "offline" ? "Host Offline" : "Connecting..."
    const dot = isOnline ? "bg-online" : "bg-fg-muted"

    const handleCopy = async () => {
        await navigator.clipboard.writeText(me.username)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }

    const openSettings = (tab: SettingsTab) => {
        setOpen(false)
        setSettingsTab(tab)
    }

    return (
        <>
            {settingsTab && <SettingsModal initialTab={settingsTab} onClose={() => setSettingsTab(null)} />}
            {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />}

            <div className="relative mt-auto border-t border-line px-2 py-2 shrink-0">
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
                            onClick={() => openSettings("account")}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs font-bold w-full cursor-pointer"
                        >
                            <Pencil size={14} /> User Settings
                        </button>
                        <button
                            onClick={() => openSettings("connection")}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs font-bold w-full cursor-pointer"
                        >
                            <Radio size={14} /> Switch Host
                        </button>
                        <button
                            onClick={handleCopy}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-xs font-bold w-full cursor-pointer"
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
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-danger/20 text-danger text-xs font-bold w-full cursor-pointer"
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
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            toggleMuteAll()
                        }}
                        title={muteAll ? "Unmute notifications (Do Not Disturb is on)" : "Mute all notifications"}
                        className={`p-1 rounded-md hover:bg-raised transition cursor-pointer shrink-0 ${
                            muteAll ? "text-danger" : "text-fg-muted hover:text-fg"
                        }`}
                    >
                        {muteAll ? <BellOff size={14} /> : <Bell size={14} />}
                    </button>
                    <Settings size={14} className="text-fg-muted shrink-0" />
                </div>
            </div>
        </>
    )
}

export default MiniProfile
