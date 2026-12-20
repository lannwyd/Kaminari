import { playNotifySound } from "./sounds"

/** Request desktop notification permission when supported and show a notification if window is hidden. */
export async function notifyIfBackground(title: string, body: string): Promise<void> {
    if (typeof document !== "undefined" && !document.hidden && document.hasFocus()) {
        return
    }
    playNotifySound()

    if (typeof Notification === "undefined") return
    try {
        if (Notification.permission === "default") {
            await Notification.requestPermission()
        }
        if (Notification.permission === "granted") {
            new Notification(title, { body })
        }
    } catch {
        // Ignore notification errors in restricted webviews
    }
}
