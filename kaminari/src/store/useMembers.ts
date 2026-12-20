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
    addMember: (serverId: string, member: Member) => void
    patchRole: (serverId: string, userId: string, role: "ADMIN" | "MEMBER") => void
    patchUser: (user: { id: string; username: string; avatar?: string | null }) => void
    removeMember: (serverId: string, userId: string) => void
    reset: () => void
}

export const useMembers = create<MembersState>((set, get) => ({
    serverId: null,
    members: [],

    load: async (serverId) => {
        const sameServer = get().serverId === serverId
        set(sameServer ? { serverId } : { serverId, members: [] })
        try {
            const res = await api.get(`/servers/${serverId}/members`)
            if (get().serverId === serverId) set({ members: res.data })
        } catch (err) {
            console.error(err)
        }
    },

    kick: async (serverId, userId) => {
        await api.delete(`/servers/${serverId}/members/${userId}`)
        get().removeMember(serverId, userId)
    },

    setRole: async (serverId, userId, role) => {
        await api.patch(`/servers/${serverId}/members/${userId}/role`, { role })
        get().patchRole(serverId, userId, role)
    },

    addMember: (serverId, member) => {
        if (get().serverId !== serverId) return
        if (get().members.some((m) => m.user.id === member.user.id)) return
        set((s) => ({ members: [...s.members, member] }))
    },

    patchRole: (serverId, userId, role) => {
        if (get().serverId !== serverId) return
        set((s) => ({
            members: s.members.map((m) => (m.user.id === userId ? { ...m, role } : m))
        }))
    },

    patchUser: (user) =>
        set((s) => ({
            members: s.members.map((m) =>
                m.user.id === user.id
                    ? { ...m, user: { ...m.user, username: user.username, ...(user.avatar !== undefined ? { avatar: user.avatar } : {}) } }
                    : m
            ),
        })),

    removeMember: (serverId, userId) => {
        if (get().serverId !== serverId) return
        set((s) => ({ members: s.members.filter((m) => m.user.id !== userId) }))
    },

    reset: () => set({ serverId: null, members: [] }),
}))