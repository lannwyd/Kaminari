import { create } from "zustand"
import { api } from "../lib/api"

export interface Friend {
    id: string 
    username: string
    avatar?: string | null
    friendshipId: string
}

export interface PendingRequest {
    id: string 
    sender: { id: string; username: string; avatar?: string | null }
}

type Tab = "all" | "pending"

interface FriendsState {
    friends: Friend[]
    pending: PendingRequest[]
    tab: Tab
    setTab: (tab: Tab) => void
    load: () => Promise<void>
    accept: (requestId: string) => Promise<void>
    decline: (requestId: string) => Promise<void>
    reset: () => void
}

export const useFriends = create<FriendsState>((set, get) => ({
    friends: [],
    pending: [],
    tab: "all",

    setTab: (tab) => set({ tab }),

    load: async () => {
        try {
            const [f, p] = await Promise.all([
                api.get("/friends"),
                api.get("/friends/pending"),
            ])
            set({ friends: f.data, pending: p.data })
        } catch (err) {
            console.error(err)
        }
    },

    accept: async (requestId) => {
        try {
            await api.patch(`/friends/${requestId}`, { status: "ACCEPTED" })
            await get().load()
        } catch (err) {
            console.error(err)
        }
    },

    decline: async (requestId) => {
        try {
            await api.delete(`/friends/${requestId}`)
            set((s) => ({ pending: s.pending.filter((p) => p.id !== requestId) }))
        } catch (err) {
            console.error(err)
        }
    },

    reset: () => set({ friends: [], pending: [], tab: "all" }),
}))