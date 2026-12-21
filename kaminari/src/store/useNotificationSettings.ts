import { create } from "zustand"

const STORAGE_KEY = "kaminari_notification_settings"

export interface NotificationSettingsSnapshot {
    muteAll: boolean
    soundEnabled: boolean
    notifyDms: boolean
    notifyChannels: boolean
    mutedServers: string[]
    mutedChannels: string[]
    mutedDms: string[]
}

const DEFAULT_SETTINGS: NotificationSettingsSnapshot = {
    muteAll: false,
    soundEnabled: true,
    notifyDms: true,
    notifyChannels: true,
    mutedServers: [],
    mutedChannels: [],
    mutedDms: [],
}

const readStringArray = (val: unknown): string[] =>
    Array.isArray(val) ? [...new Set(val.filter((x): x is string => typeof x === "string" && x.length > 0))] : []

const loadSettings = (): NotificationSettingsSnapshot => {
    try {
        if (typeof localStorage === "undefined") return { ...DEFAULT_SETTINGS }
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return { ...DEFAULT_SETTINGS }
        const parsed = JSON.parse(raw) as Partial<NotificationSettingsSnapshot>
        return {
            muteAll: Boolean(parsed.muteAll),
            soundEnabled: parsed.soundEnabled !== false,
            notifyDms: parsed.notifyDms !== false,
            notifyChannels: parsed.notifyChannels !== false,
            mutedServers: readStringArray(parsed.mutedServers),
            mutedChannels: readStringArray(parsed.mutedChannels),
            mutedDms: readStringArray(parsed.mutedDms),
        }
    } catch {
        return { ...DEFAULT_SETTINGS }
    }
}

const persistSettings = (snap: NotificationSettingsSnapshot) => {
    try {
        if (typeof localStorage !== "undefined") {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(snap))
        }
    } catch {
        // Ignore storage quota errors
    }
}

const toSnapshot = (s: NotificationSettingsSnapshot): NotificationSettingsSnapshot => ({
    muteAll: s.muteAll,
    soundEnabled: s.soundEnabled,
    notifyDms: s.notifyDms,
    notifyChannels: s.notifyChannels,
    mutedServers: s.mutedServers,
    mutedChannels: s.mutedChannels,
    mutedDms: s.mutedDms,
})

const toggleInList = (list: string[], id: string): string[] =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id]

export function shouldNotifyDmFromState(state: NotificationSettingsSnapshot, senderId: string): boolean {
    if (state.muteAll || !state.notifyDms) return false
    return !state.mutedDms.includes(senderId)
}

export function shouldNotifyChannelFromState(
    state: NotificationSettingsSnapshot,
    serverId: string,
    channelId: string
): boolean {
    if (state.muteAll || !state.notifyChannels) return false
    if (state.mutedServers.includes(serverId)) return false
    return !state.mutedChannels.includes(channelId)
}

interface NotificationSettingsState extends NotificationSettingsSnapshot {
    toggleMuteAll: () => void
    setPreference: (key: "muteAll" | "soundEnabled" | "notifyDms" | "notifyChannels", value: boolean) => void
    toggleServerMute: (serverId: string) => void
    toggleChannelMute: (channelId: string) => void
    toggleDmMute: (userId: string) => void
    unmuteServer: (serverId: string) => void
    unmuteChannel: (channelId: string) => void
    unmuteDm: (userId: string) => void
    resetSettings: () => void
}

export const useNotificationSettings = create<NotificationSettingsState>((set) => ({
    ...loadSettings(),

    toggleMuteAll: () =>
        set((s) => {
            const next = { ...toSnapshot(s), muteAll: !s.muteAll }
            persistSettings(next)
            return next
        }),

    setPreference: (key, value) =>
        set((s) => {
            const next = { ...toSnapshot(s), [key]: value }
            persistSettings(next)
            return next
        }),

    toggleServerMute: (serverId) =>
        set((s) => {
            const next = { ...toSnapshot(s), mutedServers: toggleInList(s.mutedServers, serverId) }
            persistSettings(next)
            return next
        }),

    toggleChannelMute: (channelId) =>
        set((s) => {
            const next = { ...toSnapshot(s), mutedChannels: toggleInList(s.mutedChannels, channelId) }
            persistSettings(next)
            return next
        }),

    toggleDmMute: (userId) =>
        set((s) => {
            const next = { ...toSnapshot(s), mutedDms: toggleInList(s.mutedDms, userId) }
            persistSettings(next)
            return next
        }),

    unmuteServer: (serverId) =>
        set((s) => {
            const next = { ...toSnapshot(s), mutedServers: s.mutedServers.filter((x) => x !== serverId) }
            persistSettings(next)
            return next
        }),

    unmuteChannel: (channelId) =>
        set((s) => {
            const next = { ...toSnapshot(s), mutedChannels: s.mutedChannels.filter((x) => x !== channelId) }
            persistSettings(next)
            return next
        }),

    unmuteDm: (userId) =>
        set((s) => {
            const next = { ...toSnapshot(s), mutedDms: s.mutedDms.filter((x) => x !== userId) }
            persistSettings(next)
            return next
        }),

    resetSettings: () => {
        const next = { ...DEFAULT_SETTINGS }
        persistSettings(next)
        set(next)
    },
}))
