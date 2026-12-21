import { X, User, Palette, Radio, Check, Upload, Mic, RefreshCw, Trash2, Bell, BellOff } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import axios from "axios"
import { Room } from "livekit-client"
import { useAuth } from "../../store/useAuth"
import { useTheme, type ThemePreference } from "../../store/useTheme"
import { useVoice } from "../../store/useVoice"
import { useToast } from "../../store/useToast"
import { useStore } from "../../store/useStore"
import { useDms } from "../../store/useDms"
import { useNotificationSettings } from "../../store/useNotificationSettings"
import { notifyIncomingMessage } from "../../lib/notifications"
import { applyUserUpdate } from "../../lib/syncUser"
import {
    api,
    getRecentServerUrls,
    getServerUrl,
    isValidServerUrl,
    normalizeServerUrl,
    switchHostUrl,
} from "../../lib/api"
import Avatar from "../Avatar"
import ImageAdjustModal from "../ImageAdjustModal"
import { APP_VERSION } from "../../lib/version"

export type SettingsTab = "account" | "appearance" | "notifications" | "voice" | "connection"

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
    { value: "system", label: "System" },
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
]

interface SettingsModalProps {
    initialTab?: SettingsTab
    onClose: () => void
}

export default function SettingsModal({ initialTab = "account", onClose }: SettingsModalProps) {
    const [tab, setTab] = useState<SettingsTab>(initialTab)

    const me = useAuth((s) => s.user)
    const theme = useTheme((s) => s.theme)
    const setTheme = useTheme((s) => s.setTheme)
    const toast = useToast()
    const servers = useStore((s) => s.servers)
    const dmConversations = useDms((s) => s.conversations)
    const notif = useNotificationSettings()
    const [testingNotif, setTestingNotif] = useState(false)

    // Account state
    const [username, setUsername] = useState(me?.username ?? "")
    const [savingProfile, setSavingProfile] = useState(false)
    const [uploadingAvatar, setUploadingAvatar] = useState(false)
    const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null)
    const [profileError, setProfileError] = useState("")
    const avatarInputRef = useRef<HTMLInputElement>(null)

    // Password state
    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [savingPassword, setSavingPassword] = useState(false)
    const [passwordError, setPasswordError] = useState("")

    // Host connection state
    const [hostUrl, setHostUrl] = useState(getServerUrl)
    const [hostStatus, setHostStatus] = useState<"idle" | "testing" | "ok" | "fail">("idle")
    const [switchingHost, setSwitchingHost] = useState(false)
    const [hostError, setHostError] = useState("")
    const recentHosts = getRecentServerUrls()

    // Voice device state
    const inputDeviceId = useVoice((s) => s.inputDeviceId)
    const outputDeviceId = useVoice((s) => s.outputDeviceId)
    const setAudioDevice = useVoice((s) => s.setAudioDevice)
    const [mics, setMics] = useState<MediaDeviceInfo[]>([])
    const [speakers, setSpeakers] = useState<MediaDeviceInfo[]>([])

    const refreshDevices = async () => {
        try {
            const [inputs, outputs] = await Promise.all([
                Room.getLocalDevices("audioinput", false),
                Room.getLocalDevices("audiooutput", false),
            ])
            setMics(inputs)
            setSpeakers(outputs)
        } catch {
            // Ignore in unsupported environments
        }
    }

    useEffect(() => {
        if (tab === "voice") void refreshDevices()
    }, [tab])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !pendingAvatarFile) onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose, pendingAvatarFile])

    const usernameChanged = username.trim() !== (me?.username ?? "")

    const handleAvatarUpload = async (file: File) => {
        setUploadingAvatar(true)
        setProfileError("")
        try {
            const form = new FormData()
            form.append("file", file)
            const up = await api.post("/uploads?kind=avatar", form, {
                headers: { "Content-Type": "multipart/form-data" },
            })
            const res = await api.patch("/users/me", { avatar: up.data.url })
            applyUserUpdate(res.data)
            toast.success("Avatar updated")
        } catch (err: any) {
            setProfileError(err.response?.data?.message ?? "Failed to upload avatar")
        } finally {
            setUploadingAvatar(false)
        }
    }

    const handleRemoveAvatar = async () => {
        if (uploadingAvatar) return
        setUploadingAvatar(true)
        setProfileError("")
        try {
            const res = await api.patch("/users/me", { avatar: null })
            applyUserUpdate(res.data)
            toast.info("Avatar removed")
        } catch (err: any) {
            setProfileError(err.response?.data?.message ?? "Failed to remove avatar")
        } finally {
            setUploadingAvatar(false)
        }
    }

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault()
        const name = username.trim()
        if (!name || !usernameChanged || savingProfile) return
        setSavingProfile(true)
        setProfileError("")
        try {
            const res = await api.patch("/users/me", { username: name })
            applyUserUpdate(res.data)
            toast.success("Profile updated")
        } catch (err: any) {
            setProfileError(err.response?.data?.message ?? "Failed to update profile")
        } finally {
            setSavingProfile(false)
        }
    }

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault()
        setPasswordError("")
        if (newPassword !== confirmPassword) {
            setPasswordError("New passwords do not match")
            return
        }
        setSavingPassword(true)
        try {
            await api.patch("/users/me/password", { currentPassword, newPassword })
            setCurrentPassword("")
            setNewPassword("")
            setConfirmPassword("")
            toast.success("Password updated")
        } catch (err: any) {
            setPasswordError(err.response?.data?.message ?? "Failed to change password")
        } finally {
            setSavingPassword(false)
        }
    }

    const handleTestHost = async () => {
        const clean = normalizeServerUrl(hostUrl)
        setHostUrl(clean)
        setHostError("")
        if (!isValidServerUrl(clean)) {
            setHostError("Address must start with http:// or https://")
            return
        }
        setHostStatus("testing")
        try {
            const res = await axios.get(`${clean}/health`, { timeout: 10000 })
            setHostStatus(res.data?.ok ? "ok" : "fail")
        } catch {
            setHostStatus("fail")
        }
    }

    const handleSwitchHost = async (target?: string) => {
        const clean = normalizeServerUrl(target ?? hostUrl)
        setHostUrl(clean)
        setHostError("")
        if (!isValidServerUrl(clean)) {
            setHostError("Address must start with http:// or https://")
            return
        }
        setSwitchingHost(true)
        try {
            const outcome = await switchHostUrl(clean)
            if (outcome === "kept") {
                toast.success("Switched to new host cleanly")
                onClose()
            } else {
                toast.info("Switched host — please log in")
                onClose()
            }
        } catch (err: any) {
            setHostError(err.response?.data?.message ?? "Could not reach that host")
        } finally {
            setSwitchingHost(false)
        }
    }

    const navItemClass = (active: boolean) =>
        `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition w-full text-left ${
            active ? "bg-brand-soft text-fg" : "text-fg-2 hover:bg-hover hover:text-fg"
        }`

    return (
        <>
            {pendingAvatarFile && (
                <ImageAdjustModal
                    file={pendingAvatarFile}
                    shape="circle"
                    title="Adjust Profile Picture"
                    confirmLabel="Save Picture"
                    onCancel={() => setPendingAvatarFile(null)}
                    onConfirm={async (edited) => {
                        await handleAvatarUpload(edited)
                        setPendingAvatarFile(null)
                    }}
                />
            )}
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-raised border border-line rounded-xl w-full max-w-xl h-[460px] flex overflow-hidden shadow-2xl">
                <div className="w-44 bg-base/60 border-r border-line p-3 flex flex-col gap-1 shrink-0">
                    <p className="text-[11px] uppercase font-semibold text-fg-muted px-2 mb-1">Settings</p>
                    <button type="button" onClick={() => setTab("account")} className={navItemClass(tab === "account")}>
                        <User size={14} /> Account
                    </button>
                    <button type="button" onClick={() => setTab("appearance")} className={navItemClass(tab === "appearance")}>
                        <Palette size={14} /> Appearance
                    </button>
                    <button type="button" onClick={() => setTab("notifications")} className={navItemClass(tab === "notifications")}>
                        {notif.muteAll ? <BellOff size={14} className="text-danger" /> : <Bell size={14} />} Notifications
                    </button>
                    <button type="button" onClick={() => setTab("voice")} className={navItemClass(tab === "voice")}>
                        <Mic size={14} /> Voice &amp; Audio
                    </button>
                    <button type="button" onClick={() => setTab("connection")} className={navItemClass(tab === "connection")}>
                        <Radio size={14} /> Host Connection
                    </button>
                    <div className="mt-auto pt-3 border-t border-line/70 px-2 flex items-center justify-between text-[11px] font-mono text-fg-muted">
                        <span>Version</span>
                        <span>v{APP_VERSION}</span>
                    </div>
                </div>

                <div className="flex-1 flex flex-col min-w-0">
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-line shrink-0">
                        <p className="text-fg font-semibold text-base">
                            {tab === "account"
                                ? "Account"
                                : tab === "appearance"
                                    ? "Appearance"
                                    : tab === "notifications"
                                        ? "Notifications"
                                        : tab === "voice"
                                            ? "Voice & Audio"
                                            : "Host Connection"}
                        </p>
                        <button type="button" onClick={onClose} className="text-fg-muted hover:text-fg transition cursor-pointer">
                            <X size={18} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto no-scrollbar p-5 flex flex-col gap-6">
                        {tab === "account" && (
                            <>
                                <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
                                    <div className="flex items-center gap-3">
                                        <Avatar src={me?.avatar} size="w-14 h-14" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-fg truncate">{me?.username}</p>
                                            <p className="text-xs text-fg-muted truncate">{me?.email}</p>
                                            <div className="flex items-center gap-2 mt-1.5">
                                                <input
                                                    ref={avatarInputRef}
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const f = e.target.files?.[0]
                                                        if (f) setPendingAvatarFile(f)
                                                        e.target.value = ""
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    disabled={uploadingAvatar}
                                                    onClick={() => avatarInputRef.current?.click()}
                                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-field border border-line hover:bg-hover text-xs text-fg cursor-pointer disabled:opacity-50"
                                                >
                                                    <Upload size={12} />
                                                    {uploadingAvatar ? "Uploading..." : "Change Picture"}
                                                </button>
                                                {me?.avatar && (
                                                    <button
                                                        type="button"
                                                        disabled={uploadingAvatar}
                                                        onClick={() => void handleRemoveAvatar()}
                                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-field border border-line hover:text-danger text-xs text-fg-2 cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Trash2 size={12} /> Remove
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-fg-2 text-xs mb-1 block">Username</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={username}
                                                maxLength={32}
                                                onChange={(e) => setUsername(e.target.value)}
                                                className="flex-1 bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                            />
                                            <button
                                                type="submit"
                                                disabled={!username.trim() || !usernameChanged || savingProfile}
                                                className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                {savingProfile ? "Saving..." : "Save"}
                                            </button>
                                        </div>
                                        {profileError && <p className="text-danger text-xs mt-1">{profileError}</p>}
                                    </div>
                                </form>

                                <form onSubmit={handleChangePassword} className="flex flex-col gap-3 pt-4 border-t border-line">
                                    <p className="text-xs uppercase font-semibold text-fg-muted">Change Password</p>
                                    <input
                                        type="password"
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        placeholder="Current password"
                                        required
                                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    />
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="New password (6–72 chars)"
                                        required
                                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    />
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Confirm new password"
                                        required
                                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    />
                                    {passwordError && <p className="text-danger text-xs">{passwordError}</p>}
                                    <button
                                        type="submit"
                                        disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
                                        className="self-start px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        {savingPassword ? "Updating..." : "Update Password"}
                                    </button>
                                </form>
                            </>
                        )}

                        {tab === "appearance" && (
                            <div className="flex flex-col gap-3">
                                <p className="text-xs text-fg-2">Choose how Kaminari looks on your device.</p>
                                <div className="grid grid-cols-3 gap-2">
                                    {THEME_OPTIONS.map((option) => {
                                        const active = theme === option.value
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                onClick={() => setTheme(option.value)}
                                                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border text-xs font-medium cursor-pointer transition ${
                                                    active
                                                        ? "bg-brand-soft border-brand text-fg"
                                                        : "bg-field border-line text-fg-2 hover:bg-hover hover:text-fg"
                                                }`}
                                            >
                                                {active && <Check size={13} className="text-brand-text" />}
                                                {option.label}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>
                        )}

                        {tab === "notifications" && (
                            <div className="flex flex-col gap-4">
                                <p className="text-xs text-fg-2">
                                    Control Windows desktop notifications and sounds when Kaminari is minimized or in the background. Unread red badges stay visible even when muted.
                                </p>

                                <div className="flex flex-col gap-2">
                                    {[
                                        {
                                            label: "Mute All (Do Not Disturb)",
                                            desc: "Silence all desktop notifications and message chimes.",
                                            checked: notif.muteAll,
                                            onToggle: () => notif.setPreference("muteAll", !notif.muteAll),
                                        },
                                        {
                                            label: "Notification Sound",
                                            desc: "Play a subtle chime when an unmuted message arrives in background.",
                                            checked: notif.soundEnabled,
                                            onToggle: () => notif.setPreference("soundEnabled", !notif.soundEnabled),
                                        },
                                        {
                                            label: "Direct Message Notifications",
                                            desc: "Show Windows notifications for incoming DMs.",
                                            checked: notif.notifyDms,
                                            onToggle: () => notif.setPreference("notifyDms", !notif.notifyDms),
                                        },
                                        {
                                            label: "Server Channel Notifications",
                                            desc: "Show Windows notifications for text channel messages.",
                                            checked: notif.notifyChannels,
                                            onToggle: () => notif.setPreference("notifyChannels", !notif.notifyChannels),
                                        },
                                    ].map((row) => (
                                        <button
                                            key={row.label}
                                            type="button"
                                            onClick={row.onToggle}
                                            className="flex items-center justify-between gap-3 bg-field border border-line rounded-lg px-3.5 py-2.5 text-left hover:bg-hover/60 transition cursor-pointer"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-fg">{row.label}</p>
                                                <p className="text-[11px] text-fg-muted mt-0.5">{row.desc}</p>
                                            </div>
                                            <span
                                                className={`w-9 h-5 rounded-full p-0.5 flex items-center shrink-0 transition ${
                                                    row.checked ? "bg-brand justify-end" : "bg-line justify-start"
                                                }`}
                                            >
                                                <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                                            </span>
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-2 pt-1">
                                    <button
                                        type="button"
                                        disabled={testingNotif}
                                        onClick={async () => {
                                            setTestingNotif(true)
                                            const ok = await notifyIncomingMessage({
                                                kind: "test",
                                                title: "Kaminari Test Notification",
                                                body: "Desktop notifications are working :zap:",
                                                forceTest: true,
                                            })
                                            setTestingNotif(false)
                                            if (ok) {
                                                toast.success("Test notification sent")
                                            } else {
                                                toast.error("Notification permission blocked or unavailable")
                                            }
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                                    >
                                        <Bell size={13} />
                                        {testingNotif ? "Sending..." : "Send Test Notification"}
                                    </button>
                                </div>

                                {(notif.mutedServers.length > 0 || notif.mutedChannels.length > 0 || notif.mutedDms.length > 0) && (
                                    <div className="pt-3 border-t border-line flex flex-col gap-2">
                                        <p className="text-[11px] uppercase font-semibold text-fg-muted">Muted Overrides</p>
                                        {notif.mutedServers.map((sid) => {
                                            const label = servers.find((s) => s.id === sid)?.name ?? `Server (${sid.slice(0, 6)})`
                                            return (
                                                <div key={`s-${sid}`} className="flex items-center justify-between bg-field border border-line rounded-lg px-3 py-1.5 text-xs">
                                                    <span className="text-fg-2 truncate">Server: {label}</span>
                                                    <button type="button" onClick={() => notif.unmuteServer(sid)} className="text-brand-text hover:underline cursor-pointer shrink-0">
                                                        Unmute
                                                    </button>
                                                </div>
                                            )
                                        })}
                                        {notif.mutedChannels.map((cid) => (
                                            <div key={`c-${cid}`} className="flex items-center justify-between bg-field border border-line rounded-lg px-3 py-1.5 text-xs">
                                                <span className="text-fg-2 truncate">Channel: {cid.slice(0, 8)}</span>
                                                <button type="button" onClick={() => notif.unmuteChannel(cid)} className="text-brand-text hover:underline cursor-pointer shrink-0">
                                                    Unmute
                                                </button>
                                            </div>
                                        ))}
                                        {notif.mutedDms.map((uid) => {
                                            const label = dmConversations.find((c) => c.user.id === uid)?.user.username ?? `User (${uid.slice(0, 6)})`
                                            return (
                                                <div key={`d-${uid}`} className="flex items-center justify-between bg-field border border-line rounded-lg px-3 py-1.5 text-xs">
                                                    <span className="text-fg-2 truncate">DM: {label}</span>
                                                    <button type="button" onClick={() => notif.unmuteDm(uid)} className="text-brand-text hover:underline cursor-pointer shrink-0">
                                                        Unmute
                                                    </button>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === "voice" && (
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs text-fg-2">Select your microphone and speaker devices.</p>
                                    <button
                                        type="button"
                                        onClick={() => void refreshDevices()}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-field border border-line text-xs text-fg-2 hover:text-fg cursor-pointer"
                                    >
                                        <RefreshCw size={12} /> Refresh
                                    </button>
                                </div>

                                <div>
                                    <label className="text-fg-2 text-xs mb-1 block">Input Device (Microphone)</label>
                                    <select
                                        value={inputDeviceId}
                                        onChange={(e) => void setAudioDevice("audioinput", e.target.value)}
                                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    >
                                        <option value="">System Default</option>
                                        {mics.map((d) => (
                                            <option key={d.deviceId} value={d.deviceId}>
                                                {d.label || `Microphone (${d.deviceId.slice(0, 6)})`}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-fg-2 text-xs mb-1 block">Output Device (Speakers / Headphones)</label>
                                    <select
                                        value={outputDeviceId}
                                        onChange={(e) => void setAudioDevice("audiooutput", e.target.value)}
                                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    >
                                        <option value="">System Default</option>
                                        {speakers.map((d) => (
                                            <option key={d.deviceId} value={d.deviceId}>
                                                {d.label || `Output (${d.deviceId.slice(0, 6)})`}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}

                        {tab === "connection" && (
                            <div className="flex flex-col gap-4">
                                <div>
                                    <p className="text-xs text-fg-2 mb-2">
                                        Paste a friend&apos;s active host link to switch hosts without logging out (when sharing the same group database).
                                    </p>
                                    <label className="text-fg-2 text-xs mb-1 block">Host server URL</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={hostUrl}
                                            onChange={(e) => {
                                                setHostUrl(e.target.value)
                                                setHostStatus("idle")
                                                setHostError("")
                                            }}
                                            placeholder="https://....trycloudflare.com"
                                            className="flex-1 bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => void handleTestHost()}
                                            disabled={hostStatus === "testing"}
                                            className="px-3 py-2 rounded-lg bg-hover hover:bg-line text-fg text-xs font-medium cursor-pointer"
                                        >
                                            {hostStatus === "testing" ? "Testing..." : "Test"}
                                        </button>
                                    </div>
                                    {hostStatus === "ok" && <p className="text-online text-xs mt-1">Host reachable</p>}
                                    {hostStatus === "fail" && <p className="text-danger text-xs mt-1">Cannot reach host</p>}
                                    {hostError && <p className="text-danger text-xs mt-1">{hostError}</p>}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => void handleSwitchHost()}
                                    disabled={switchingHost || !hostUrl.trim()}
                                    className="self-start px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                                >
                                    {switchingHost ? "Switching..." : "Connect to Host"}
                                </button>

                                {recentHosts.length > 0 && (
                                    <div className="pt-3 border-t border-line flex flex-col gap-2">
                                        <p className="text-xs uppercase font-semibold text-fg-muted">Recent Hosts</p>
                                        {recentHosts.map((url) => (
                                            <div key={url} className="flex items-center justify-between gap-2 bg-field border border-line rounded-lg px-3 py-2">
                                                <p className="text-xs text-fg truncate">{url}</p>
                                                {url === getServerUrl() ? (
                                                    <span className="text-[11px] text-online shrink-0 font-medium">Active</span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => void handleSwitchHost(url)}
                                                        className="text-[11px] text-brand-text hover:underline shrink-0 cursor-pointer"
                                                    >
                                                        Switch
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
        </>
    )
}
