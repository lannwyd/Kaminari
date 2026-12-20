import { create } from 'zustand'
import { api } from '../lib/api'

export interface AuthUser {
    id: string
    username: string
    email: string
    avatar?: string | null
}

interface AuthState {
    user: AuthUser | null
    token: string | null
    setAuth: (user: AuthUser, token: string) => void
    logout: () => void
    updateUser: (user: AuthUser) => void
    verifySession: () => Promise<void>
}

const safeGet = (key: string): string | null =>
    typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null

export const useAuth = create<AuthState>((set, get) => ({
    user: JSON.parse(safeGet('user') ?? 'null'),
    token: safeGet('token'),

    setAuth: (user, token) => {
        localStorage.setItem('token', token)
        localStorage.setItem('user', JSON.stringify(user))
        set({ user, token })
    },

    updateUser: (user) => {
        localStorage.setItem('user', JSON.stringify(user))
        set({ user })
    },

    logout: () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        set({ user: null, token: null })
    },

    verifySession: async () => {
        if (!get().token) return
        try {
            const res = await api.get('/auth/me')
            if (res.data?.id) {
                get().updateUser(res.data)
            }
        } catch (err: any) {
            // 401 is handled by axios interceptor; clear stale sessions if an account no longer exists (404)
            if (err?.response?.status === 404) {
                get().logout()
            }
        }
    },
}))
