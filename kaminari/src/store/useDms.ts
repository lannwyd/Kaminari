import { create } from "zustand"
import { api, isNetworkError } from "../lib/api"
import { useToast } from "./useToast"

export interface DmUser {
    id: string
    username: string
    avatar?: string | null
}

export interface DmConversation {
    user: DmUser
    lastMessage: { content: string; createdAt: string | null }
}

export interface DirectMessage {
    id: string
    content: string
    senderId: string
    receiverId: string
    createdAt: string | null
}

interface DmsState {
    conversations: DmConversation[]
    load: () => Promise<void>
    onNewMessage: (m: DirectMessage, myId: string) => void
    patchUser: (user: { id: string; username: string; avatar?: string | null }) => void
    reset: () => void
}

export const useDms = create<DmsState>((set, get) => ({
    conversations: [],

    load: async () => {
        try {
            const res = await api.get("/dms")
            set({ conversations: res.data })
        } catch (err: any) {
            console.error(err)
            if (!isNetworkError(err)) {
                useToast.getState().error(err.response?.data?.message ?? "Failed to load direct messages")
            }
        }
    },

    onNewMessage: (m, myId) => {
        const otherId = m.senderId === myId ? m.receiverId : m.senderId
        const existing = get().conversations.find((c) => c.user.id === otherId)

        if (!existing) {
            get().load()
            return
        }

        const updated = { ...existing, lastMessage: { content: m.content, createdAt: m.createdAt } }
        set({
            conversations: [updated, ...get().conversations.filter((c) => c.user.id !== otherId)]
        })
    },

    patchUser: (u) =>
        set((s) => ({
            conversations: s.conversations.map((c) =>
                c.user.id === u.id
                    ? { ...c, user: { ...c.user, username: u.username, ...(u.avatar !== undefined ? { avatar: u.avatar } : {}) } }
                    : c
            ),
        })),

    reset: () => set({ conversations: [] }),
}))