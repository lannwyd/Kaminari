import { create } from "zustand"
import { api } from "../lib/api"

export interface Member {
    id: string
    role: "ADMIN" | "MEMBER"
    user: { id: string; username: string; avatar?: string | null }
}

interface MembersState {
    serverId: string | null
    members: Member[]
    load: (serverId: string) => Promise<void>
    kick: (serverId: string, userId: string) => Promise<void>
    setRole: (serverId: string, userId: string, role: "ADMIN" | "MEMBER") => Promise<void>
    reset: () => void
}

export const useMembers = create<MembersState>((set, get) => ({
    serverId: null,
    members: [],

    load: async (serverId) => {
        set({ serverId, members: [] })
        try {
            const res = await api.get(`/servers/${serverId}/members`)
            if (get().serverId === serverId) set({ members: res.data })
        } catch (err) {
            console.error(err)
        }
    },

    kick: async (serverId, userId) => {
        await api.delete(`/servers/${serverId}/members/${userId}`)
        set((s) => ({ members: s.members.filter((m) => m.user.id !== userId) }))
    },

    setRole: async (serverId, userId, role) => {
        await api.patch(`/servers/${serverId}/members/${userId}/role`, { role })
        set((s) => ({
            members: s.members.map((m) => (m.user.id === userId ? { ...m, role } : m))
        }))
    },

    reset: () => set({ serverId: null, members: [] }),
}))