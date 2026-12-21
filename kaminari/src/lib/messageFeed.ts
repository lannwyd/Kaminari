const GROUP_WINDOW_MS = 5 * 60 * 1000

/** Extract a local calendar day key (YYYY-M-D) from an ISO timestamp. */
export function dayKey(iso: string | null): string {
    if (!iso) return ""
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

/** Format a friendly day separator label ("Today", "Yesterday", or full date). */
export function formatDayLabel(iso: string | null, now = new Date()): string {
    if (!iso) return ""
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ""

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const msgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const diffDays = Math.round((today - msgDay) / 86_400_000)

    if (diffDays === 0) return "Today"
    if (diffDays === 1) return "Yesterday"
    return d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })
}

/** Return true when consecutive non-reply messages from one author fall within 5 minutes on the same day. */
export function shouldGroupMessage(
    msg: { user: { id: string }; createdAt: string | null; replyTo?: unknown | null },
    prev: { user: { id: string }; createdAt: string | null } | undefined,
    sameDay: boolean
): boolean {
    if (!prev || !sameDay || msg.replyTo) return false
    if (msg.user.id !== prev.user.id) return false
    if (!msg.createdAt || !prev.createdAt) return false
    const diff = new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime()
    return diff >= 0 && diff <= GROUP_WINDOW_MS
}
