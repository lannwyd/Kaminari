import { create } from "zustand"

interface PresenceState {
    onlineIds: string[]
    setOnline: (ids: string[]) => void
    markOnline: (id: string) => void
    markOffline: (id: string) => void
    clear: () => void
}

export const usePresence = create<PresenceState>((set) => ({
    onlineIds: [],
    setOnline: (ids) => set({ onlineIds: ids }),
    markOnline: (id) => set((s) => s.onlineIds.includes(id) ? s : { onlineIds: [...s.onlineIds, id] }),
    markOffline: (id) => set((s) => ({ onlineIds: s.onlineIds.filter((x) => x !== id) })),
    clear: () => set({ onlineIds: [] }),
}))