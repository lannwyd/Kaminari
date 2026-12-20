import { create } from "zustand"
import { api } from "../lib/api"

interface UnreadState {
    channels: Record<string, { serverId: string; count: number }>
    dms: Record<string, number>
    load: () => Promise<void>
    markChannelRead: (channelId: string) => Promise<void>
    markDmRead: (userId: string) => Promise<void>
    incrementChannel: (serverId: string, channelId: string) => void
    incrementDm: (userId: string) => void
    clearServer: (serverId: string) => void
    reset: () => void
}

export const useUnread = create<UnreadState>((set, get) => ({
    channels: {},
    dms: {},

    load: async () => {
        try {
            const res = await api.get("/read-states")
            set({
                channels: res.data?.channels ?? {},
                dms: res.data?.dms ?? {},
            })
        } catch {
            // Keep existing counts if network fails temporarily
        }
    },

    markChannelRead: async (channelId) => {
        if (get().channels[channelId]) {
            set((s) => {
                const next = { ...s.channels }
                delete next[channelId]
                return { channels: next }
            })
        }
        try {
            await api.put("/read-states", { targetType: "CHANNEL", targetId: channelId })
        } catch {
            // Ignore transient failure
        }
    },

    markDmRead: async (userId) => {
        if (get().dms[userId]) {
            set((s) => {
                const next = { ...s.dms }
                delete next[userId]
                return { dms: next }
            })
        }
        try {
            await api.put("/read-states", { targetType: "DM", targetId: userId })
        } catch {
            // Ignore transient failure
        }
    },

    incrementChannel: (serverId, channelId) =>
        set((s) => ({
            channels: {
                ...s.channels,
                [channelId]: {
                    serverId,
                    count: (s.channels[channelId]?.count ?? 0) + 1,
                },
            },
        })),

    incrementDm: (userId) =>
        set((s) => ({
            dms: {
                ...s.dms,
                [userId]: (s.dms[userId] ?? 0) + 1,
            },
        })),

    clearServer: (serverId) =>
        set((s) => {
            const next: typeof s.channels = {}
            for (const [cid, entry] of Object.entries(s.channels)) {
                if (entry.serverId !== serverId) next[cid] = entry
            }
            return { channels: next }
        }),

    reset: () => set({ channels: {}, dms: {} }),
}))
