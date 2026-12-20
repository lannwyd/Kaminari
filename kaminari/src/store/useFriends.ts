import { create } from "zustand"
import { api, isNetworkError } from "../lib/api"
import { useToast } from "./useToast"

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

export interface OutgoingRequest {
    id: string
    receiver: { id: string; username: string; avatar?: string | null }
}

export interface BlockedUser {
    id: string
    user: { id: string; username: string; avatar?: string | null }
}

export type FriendTab = "all" | "pending" | "outgoing" | "blocked"

interface FriendsState {
    friends: Friend[]
    pending: PendingRequest[]
    outgoing: OutgoingRequest[]
    blocked: BlockedUser[]
    tab: FriendTab
    setTab: (tab: FriendTab) => void
    load: () => Promise<void>
    accept: (requestId: string) => Promise<void>
    decline: (requestId: string) => Promise<void>
    remove: (friendshipId: string) => Promise<void>
    block: (userId: string) => Promise<void>
    unblock: (friendshipId: string) => Promise<void>
    patchUser: (user: { id: string; username: string; avatar?: string | null }) => void
    reset: () => void
}

export const useFriends = create<FriendsState>((set, get) => ({
    friends: [],
    pending: [],
    outgoing: [],
    blocked: [],
    tab: "all",

    setTab: (tab) => set({ tab }),

    load: async () => {
        try {
            const [f, p, o, b] = await Promise.all([
                api.get("/friends"),
                api.get("/friends/pending"),
                api.get("/friends/outgoing"),
                api.get("/friends/blocked"),
            ])
            set({
                friends: f.data,
                pending: p.data,
                outgoing: o.data,
                blocked: b.data,
            })
        } catch (err: any) {
            console.error(err)
            if (!isNetworkError(err)) {
                useToast.getState().error(err.response?.data?.message ?? "Failed to load friends")
            }
        }
    },

    accept: async (requestId) => {
        try {
            await api.patch(`/friends/${requestId}`, { status: "ACCEPTED" })
            await get().load()
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to accept friend request")
        }
    },

    decline: async (requestId) => {
        try {
            await api.delete(`/friends/${requestId}`)
            set((s) => ({
                pending: s.pending.filter((p) => p.id !== requestId),
                outgoing: s.outgoing.filter((o) => o.id !== requestId),
            }))
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to remove request")
        }
    },

    remove: async (friendshipId) => {
        try {
            await api.delete(`/friends/${friendshipId}`)
            set((s) => ({ friends: s.friends.filter((f) => f.friendshipId !== friendshipId) }))
            useToast.getState().info("Friend removed")
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to remove friend")
        }
    },

    block: async (userId) => {
        try {
            await api.post("/friends/block", { userId })
            await get().load()
            useToast.getState().info("User blocked")
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to block user")
        }
    },

    unblock: async (friendshipId) => {
        try {
            await api.delete(`/friends/${friendshipId}`)
            set((s) => ({ blocked: s.blocked.filter((b) => b.id !== friendshipId) }))
            useToast.getState().info("User unblocked")
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to unblock user")
        }
    },

    patchUser: (u) => {
        const patchPerson = <T extends { id: string; username: string; avatar?: string | null }>(p: T): T =>
            p.id === u.id ? { ...p, username: u.username, ...(u.avatar !== undefined ? { avatar: u.avatar } : {}) } : p
        set((s) => ({
            friends: s.friends.map(patchPerson),
            pending: s.pending.map((p) => ({ ...p, sender: patchPerson(p.sender) })),
            outgoing: s.outgoing.map((o) => ({ ...o, receiver: patchPerson(o.receiver) })),
            blocked: s.blocked.map((b) => ({ ...b, user: patchPerson(b.user) })),
        }))
    },

    reset: () => set({ friends: [], pending: [], outgoing: [], blocked: [], tab: "all" }),
}))
