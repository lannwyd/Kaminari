import { create } from "zustand"

export type ToastKind = "error" | "success" | "info"

export interface ToastItem {
    id: number
    kind: ToastKind
    message: string
}

interface ToastState {
    toasts: ToastItem[]
    push: (kind: ToastKind, message: string) => void
    error: (message: string) => void
    success: (message: string) => void
    info: (message: string) => void
    dismiss: (id: number) => void
}

let nextId = 1

export const useToast = create<ToastState>((set) => ({
    toasts: [],

    push: (kind, message) => {
        const id = nextId++
        set((s) => ({ toasts: [...s.toasts.slice(-4), { id, kind, message }] }))
        setTimeout(() => {
            set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
        }, 4500)
    },

    error: (message) => useToast.getState().push("error", message),
    success: (message) => useToast.getState().push("success", message),
    info: (message) => useToast.getState().push("info", message),

    dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
