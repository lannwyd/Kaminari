import { create } from "zustand"

interface ConnectionState {
    connected: boolean
    reconnecting: boolean
    error: string
    setConnected: () => void
    setDisconnected: (reconnecting?: boolean, error?: string) => void
    reset: () => void
}

export const useConnection = create<ConnectionState>((set) => ({
    connected: false,
    reconnecting: false,
    error: "",

    setConnected: () => set({ connected: true, reconnecting: false, error: "" }),
    setDisconnected: (reconnecting = true, error = "") =>
        set({ connected: false, reconnecting, error }),
    reset: () => set({ connected: false, reconnecting: false, error: "" }),
}))
