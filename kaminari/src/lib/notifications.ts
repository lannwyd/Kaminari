import { playNotifySound } from "./sounds"
import { replaceEmojiShortcodes } from "./emojis"
import {
    shouldNotifyChannelFromState,
    shouldNotifyDmFromState,
    useNotificationSettings,
} from "../store/useNotificationSettings"

const SOUND_COOLDOWN_MS = 1500
let lastSoundAt = 0
let actionListenerBound = false

export interface IncomingNotificationOptions {
    kind: "dm" | "channel" | "test"
    title: string
    body: string
    serverId?: string
    channelId?: string
    senderId?: string
    forceTest?: boolean
}

const isTauriRuntime = (): boolean =>
    typeof window !== "undefined" && "__TAURI_INTERNALS__" in window

export const isAppInBackground = (): boolean => {
    if (typeof document === "undefined") return false
    return document.hidden || !document.hasFocus()
}

export const formatNotificationBody = (raw: string): string => {
    const clean = replaceEmojiShortcodes(raw.trim())
    if (!clean) return "Sent an attachment"
    return clean.length > 160 ? `${clean.slice(0, 159)}…` : clean
}

const bindTauriClickFocus = async () => {
    if (actionListenerBound || !isTauriRuntime()) return
    actionListenerBound = true
    try {
        const [{ onAction }, { invoke }] = await Promise.all([
            import("@tauri-apps/plugin-notification"),
            import("@tauri-apps/api/core"),
        ])
        await onAction(() => {
            void invoke("focus_main_window").catch(() => {})
        })
    } catch {
        actionListenerBound = false
    }
}

/**
 * Request notification permission proactively while the window is active,
 * and register click-to-focus handling on Tauri desktop builds.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
    if (isTauriRuntime()) {
        try {
            const plugin = await import("@tauri-apps/plugin-notification")
            let granted = await plugin.isPermissionGranted()
            if (!granted) {
                granted = (await plugin.requestPermission()) === "granted"
            }
            if (granted) {
                void bindTauriClickFocus()
            }
            return granted
        } catch {
            return false
        }
    }

    if (typeof Notification === "undefined") return false
    try {
        if (Notification.permission === "granted") return true
        if (Notification.permission === "default") {
            return (await Notification.requestPermission()) === "granted"
        }
        return false
    } catch {
        return false
    }
}

/**
 * Dispatch a sound chime and native OS notification for incoming messages
 * when Kaminari is minimized, hidden in the tray, or unfocused.
 */
export async function notifyIncomingMessage(opts: IncomingNotificationOptions): Promise<boolean> {
    const settings = useNotificationSettings.getState()

    if (!opts.forceTest) {
        if (!isAppInBackground()) return false
        if (opts.kind === "dm" && !shouldNotifyDmFromState(settings, opts.senderId ?? "")) {
            return false
        }
        if (
            opts.kind === "channel" &&
            !shouldNotifyChannelFromState(settings, opts.serverId ?? "", opts.channelId ?? "")
        ) {
            return false
        }
    }

    const now = Date.now()
    if (settings.soundEnabled && (opts.forceTest || !settings.muteAll) && now - lastSoundAt >= SOUND_COOLDOWN_MS) {
        lastSoundAt = now
        playNotifySound()
    }

    const body = formatNotificationBody(opts.body)

    if (isTauriRuntime()) {
        try {
            const plugin = await import("@tauri-apps/plugin-notification")
            let granted = await plugin.isPermissionGranted()
            if (!granted) {
                granted = (await plugin.requestPermission()) === "granted"
            }
            if (!granted) return false
            void bindTauriClickFocus()
            plugin.sendNotification({ title: opts.title, body })
            return true
        } catch {
            return false
        }
    }

    if (typeof Notification === "undefined") return false
    try {
        if (Notification.permission === "default") {
            await Notification.requestPermission()
        }
        if (Notification.permission === "granted") {
            new Notification(opts.title, { body })
            return true
        }
    } catch {
        // Ignore notification errors in restricted webviews
    }
    return false
}
