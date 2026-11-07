import { create } from 'zustand'

interface User {
    id: string
    username: string
    email: string
    avatar?: string | null
}

interface AuthState {
    user: User | null
    token: string | null
    setAuth: (user: User, token: string) => void
    logout: () => void
    updateUser: (user: User) => void
}

export const useAuth = create<AuthState>((set) => ({
    user: JSON.parse(localStorage.getItem('user') ?? 'null'),
    token: localStorage.getItem('token'),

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
    }

    
}))