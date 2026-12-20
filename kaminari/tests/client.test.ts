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
const { normalizeServerUrl, isValidServerUrl } = await import("../src/lib/api")

describe("client stores", () => {
    beforeEach(() => {
        usePresence.getState().clear()
        useUnread.getState().reset()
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

    it("validates and normalizes server host URLs", () => {
        expect(normalizeServerUrl(" https://abc.trycloudflare.com/// ")).toBe("https://abc.trycloudflare.com")
        expect(isValidServerUrl("https://abc.trycloudflare.com")).toBe(true)
        expect(isValidServerUrl("ftp://invalid.com")).toBe(false)
    })
})
