import { describe, expect, it, beforeEach } from "vitest"

const storage = new Map<string, string>()
;(globalThis as any).localStorage = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => { storage.set(k, v) },
    removeItem: (k: string) => { storage.delete(k) },
    clear: () => { storage.clear() },
}

const { usePresence } = await import("../src/store/usePresence")
const { useUnread } = await import("../src/store/useUnread")
const { useToast } = await import("../src/store/useToast")
const { useConnection } = await import("../src/store/useConnection")
const { normalizeServerUrl, isValidServerUrl, isSecureServerUrl, isNetworkError, switchHostUrl } = await import("../src/lib/api")
const { getCachedChat, setCachedChat, patchUserInCache, clearChatCache } = await import("../src/lib/chatCache")
const { dayKey, formatDayLabel, shouldGroupMessage } = await import("../src/lib/messageFeed")
const { replaceEmojiShortcodes, searchEmojis, recordRecentEmoji, getRecentEmojis } = await import("../src/lib/emojis")
const {
    useNotificationSettings,
    shouldNotifyDmFromState,
    shouldNotifyChannelFromState,
} = await import("../src/store/useNotificationSettings")
const { formatNotificationBody } = await import("../src/lib/notifications")
const { APP_VERSION } = await import("../src/lib/version")

describe("client stores", () => {
    beforeEach(() => {
        usePresence.getState().clear()
        useUnread.getState().reset()
        useConnection.getState().reset()
    })

    it("tracks scoped presence list, online, and offline events", () => {
        usePresence.getState().setOnline(["u1", "u2"])
        usePresence.getState().markOnline("u2")
        usePresence.getState().markOnline("u3")
        expect(usePresence.getState().onlineIds).toEqual(["u1", "u2", "u3"])

        usePresence.getState().markOffline("u2")
        expect(usePresence.getState().onlineIds).toEqual(["u1", "u3"])
    })

    it("tracks unread counts per channel, server, and DM", () => {
        const unread = useUnread.getState()
        unread.incrementChannel("srv1", "ch1")
        unread.incrementChannel("srv1", "ch1")
        unread.incrementChannel("srv2", "ch2")
        unread.incrementDm("u5")

        expect(useUnread.getState().channels.ch1?.count).toBe(2)
        expect(useUnread.getState().dms.u5).toBe(1)

        unread.clearServer("srv1")
        expect(useUnread.getState().channels.ch1).toBeUndefined()
        expect(useUnread.getState().channels.ch2?.count).toBe(1)
    })

    it("pushes and dismisses toast messages", () => {
        useToast.getState().error("Failed")
        const list = useToast.getState().toasts
        expect(list.length).toBeGreaterThan(0)
        const last = list[list.length - 1]!
        useToast.getState().dismiss(last.id)
        expect(useToast.getState().toasts.some((t) => t.id === last.id)).toBe(false)
    })

    it("validates and normalizes server host URLs", async () => {
        expect(normalizeServerUrl(" https://abc.trycloudflare.com/// ")).toBe("https://abc.trycloudflare.com")
        expect(isValidServerUrl("https://abc.trycloudflare.com")).toBe(true)
        expect(isValidServerUrl("ftp://invalid.com")).toBe(false)
        expect(isSecureServerUrl("https://abc.trycloudflare.com")).toBe(true)
        expect(isSecureServerUrl("http://localhost:3000")).toBe(true)
        expect(isSecureServerUrl("http://127.0.0.1:3000")).toBe(true)
        expect(isSecureServerUrl("http://untrusted-remote.example.com")).toBe(false)
        await expect(switchHostUrl("http://untrusted-remote.example.com")).rejects.toThrow("https://")
        expect(isNetworkError({ code: "ERR_NETWORK" })).toBe(true)
        expect(isNetworkError({ response: { status: 401 } })).toBe(false)
    })

    it("tracks connection phases, retry nonces, and resync counters", () => {
        const conn = useConnection.getState()
        expect(conn.phase).toBe("connecting")
        expect(conn.syncVersion).toBe(0)

        conn.setConnecting("https://host-a.trycloudflare.com")
        expect(useConnection.getState().checking).toBe(true)
        expect(useConnection.getState().hostUrl).toBe("https://host-a.trycloudflare.com")

        conn.setOffline("No host server is responding")
        expect(useConnection.getState().phase).toBe("offline")
        expect(useConnection.getState().connected).toBe(false)

        conn.requestRetry()
        expect(useConnection.getState().probeNonce).toBe(1)

        conn.setConnected("https://host-b.trycloudflare.com")
        conn.bumpSync()
        expect(useConnection.getState().phase).toBe("connected")
        expect(useConnection.getState().connected).toBe(true)
        expect(useConnection.getState().syncVersion).toBe(1)
    })

    it("caches messages and updates user avatars across cached messages", () => {
        clearChatCache()
        setCachedChat("h:c:1", {
            hasMore: false,
            messages: [
                {
                    id: "m1",
                    content: "hi",
                    createdAt: null,
                    user: { id: "u1", username: "old", avatar: "/old.png" },
                },
            ],
        })
        patchUserInCache({ id: "u1", username: "newname", avatar: "/new.png" })
        const entry = getCachedChat("h:c:1")
        expect(entry?.messages[0]?.user.avatar).toBe("/new.png")
        expect(entry?.messages[0]?.user.username).toBe("newname")
    })

    it("groups consecutive messages within 5 minutes and detects day boundaries", () => {
        const base = new Date("2026-12-20T12:00:00.000Z")
        const t1 = "2026-12-20T12:00:00.000Z"
        const t2 = "2026-12-20T12:03:00.000Z"
        const t3 = "2026-12-20T12:12:00.000Z"

        expect(formatDayLabel(t1, base)).toBe("Today")
        expect(dayKey(t1)).toBe(dayKey(t2))
        expect(shouldGroupMessage({ user: { id: "u1" }, createdAt: t2 }, { user: { id: "u1" }, createdAt: t1 }, true)).toBe(true)
        expect(shouldGroupMessage({ user: { id: "u1" }, createdAt: t2, replyTo: { id: "m0" } }, { user: { id: "u1" }, createdAt: t1 }, true)).toBe(false)
        expect(shouldGroupMessage({ user: { id: "u1" }, createdAt: t3 }, { user: { id: "u1" }, createdAt: t1 }, true)).toBe(false)
        expect(shouldGroupMessage({ user: { id: "u2" }, createdAt: t2 }, { user: { id: "u1" }, createdAt: t1 }, true)).toBe(false)
    })

    it("injects APP_VERSION matching package.json", async () => {
        const pkg = (await import("../package.json", { with: { type: "json" } })).default
        expect(APP_VERSION).toBe(pkg.version)
        expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/)
    })

    it("resolves emoji shortcodes, searches catalog, and tracks recent emojis", () => {
        expect(replaceEmojiShortcodes("GG :fire: :thumbsup: :unknown_code:")).toBe("GG 🔥 👍 :unknown_code:")
        expect(searchEmojis("zap", 5).some((e) => e.emoji === "⚡")).toBe(true)
        expect(searchEmojis("heart", 5).length).toBeGreaterThan(0)

        storage.clear()
        recordRecentEmoji("🔥")
        recordRecentEmoji("⚡")
        recordRecentEmoji("🔥")
        expect(getRecentEmojis()).toEqual(["🔥", "⚡"])
    })

    it("evaluates global, category, and per-target notification mute rules", () => {
        const store = useNotificationSettings.getState()
        store.resetSettings()

        expect(shouldNotifyDmFromState(useNotificationSettings.getState(), "u2")).toBe(true)
        expect(shouldNotifyChannelFromState(useNotificationSettings.getState(), "s1", "c1")).toBe(true)

        store.toggleDmMute("u2")
        expect(shouldNotifyDmFromState(useNotificationSettings.getState(), "u2")).toBe(false)
        expect(shouldNotifyDmFromState(useNotificationSettings.getState(), "u3")).toBe(true)

        store.toggleChannelMute("c1")
        expect(shouldNotifyChannelFromState(useNotificationSettings.getState(), "s1", "c1")).toBe(false)
        expect(shouldNotifyChannelFromState(useNotificationSettings.getState(), "s1", "c2")).toBe(true)

        store.toggleServerMute("s1")
        expect(shouldNotifyChannelFromState(useNotificationSettings.getState(), "s1", "c2")).toBe(false)
        expect(shouldNotifyChannelFromState(useNotificationSettings.getState(), "s2", "c3")).toBe(true)

        store.setPreference("notifyChannels", false)
        expect(shouldNotifyChannelFromState(useNotificationSettings.getState(), "s2", "c3")).toBe(false)

        store.setPreference("muteAll", true)
        expect(shouldNotifyDmFromState(useNotificationSettings.getState(), "u3")).toBe(false)

        expect(formatNotificationBody("  GG :fire: :zap:  ")).toBe("GG 🔥 ⚡")
        expect(formatNotificationBody("")).toBe("Sent an attachment")
    })
})
