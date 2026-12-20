import { create } from "zustand"

export type ConnectionPhase = "connecting" | "connected" | "offline"

interface ConnectionState {
    phase: ConnectionPhase
    connected: boolean
    reconnecting: boolean
    checking: boolean
    error: string
    hostUrl: string
    syncVersion: number
    probeNonce: number
    setConnecting: (hostUrl: string) => void
    setConnected: (hostUrl?: string) => void
    setOffline: (error?: string) => void
    setChecking: (checking: boolean) => void
    bumpSync: () => void
    requestRetry: () => void
    reset: () => void
}

export const useConnection = create<ConnectionState>((set) => ({
    phase: "connecting",
    connected: false,
    reconnecting: false,
    checking: false,
    error: "",
    hostUrl: "",
    syncVersion: 0,
    probeNonce: 0,

    setConnecting: (hostUrl) =>
        set({
            phase: "connecting",
            connected: false,
            reconnecting: true,
            checking: true,
            error: "",
            hostUrl,
        }),

    setConnected: (hostUrl) =>
        set((s) => ({
            phase: "connected",
            connected: true,
            reconnecting: false,
            checking: false,
            error: "",
            hostUrl: hostUrl ?? s.hostUrl,
        })),

    setOffline: (error = "") =>
        set({
            phase: "offline",
            connected: false,
            reconnecting: false,
            checking: false,
            error,
        }),

    setChecking: (checking) => set({ checking }),

    bumpSync: () => set((s) => ({ syncVersion: s.syncVersion + 1 })),

    requestRetry: () => set((s) => ({ probeNonce: s.probeNonce + 1, checking: true })),

    reset: () =>
        set({
            phase: "connecting",
            connected: false,
            reconnecting: false,
            checking: false,
            error: "",
            hostUrl: "",
            syncVersion: 0,
            probeNonce: 0,
        }),
}))
