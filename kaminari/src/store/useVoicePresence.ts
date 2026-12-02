import { create } from "zustand"

interface VoicePresenceState {
    channels: Record<string, string[]>
    setChannelUsers: (channelId: string, userIds: string[]) => void
    reset: () => void
}

export const useVoicePresence = create<VoicePresenceState>((set) => ({
    channels: {},
    setChannelUsers: (channelId, userIds) =>
        set((state) => {
            const next = { ...state.channels }
            if (userIds.length === 0) delete next[channelId]
            else next[channelId] = userIds
            return { channels: next }
        }),
    reset: () => set({ channels: {} }),
}))
