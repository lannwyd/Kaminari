import { create } from "zustand"

type View = "friends" | "dm" | "channel" | "voice" | "request"
interface Server {
    id: string
    name: string
    icon?: string | null
    ownerId?: string
}

interface Channel {
    id: string
    name: string
    type: "text" | "voice"
    serverId?: string
}

interface User {
    id: string
    username: string
    avatar?: string | null
}

interface AppState {
    view: View

    selectedServer: Server | null
    selectedChannel: Channel | null
    selectedDM: User | null

    inVoiceChannel: Channel | null
    servers: Server[]
    setServers: (servers: Server[]) => void
    addServer: (server: Server) => void
    removeServer: (id: string) => void
    patchServer: (server: Server) => void

    setView: (view: View) => void
    setSelectedServer: (server: Server | null) => void
    setSelectedChannel: (channel: Channel | null) => void
    openDM: (user: User) => void
    patchDmUser: (user: User) => void
    joinVoiceChannel: (channel: Channel) => void
    leaveVoiceChannel: () => void
    reset: () => void
}

export const useStore = create<AppState>((set) => ({
    view: "friends",
    selectedServer: null,
    selectedChannel: null,
    selectedDM: null,
    inVoiceChannel: null,
    servers: [],
    setServers: (servers) => set({ servers }),
    addServer: (server) => set((state) => ({ servers: [...state.servers, server] })),
    removeServer: (id) => set((state) => ({ servers: state.servers.filter((s) => s.id !== id) })),

    patchServer: (server) => set((state) => ({
        servers: state.servers.map((s) => (s.id === server.id ? { ...s, ...server } : s)),
        selectedServer: state.selectedServer?.id === server.id
            ? { ...state.selectedServer, ...server }
            : state.selectedServer
    })),
    
    setView: (view) => set({ view }),

    setSelectedServer: (server) => set({
        selectedServer: server,
        selectedChannel: null,
        view: server ? "channel" : "friends"
    }),

    setSelectedChannel: (channel) => set({
        selectedChannel: channel,
        view: "channel"
    }),

    openDM: (user) => set({
        selectedDM: user,
        selectedServer: null,
        selectedChannel: null,
        view: "dm"
    }),

    patchDmUser: (user) => set((state) => ({
        selectedDM: state.selectedDM?.id === user.id
            ? { ...state.selectedDM, username: user.username, ...(user.avatar !== undefined ? { avatar: user.avatar } : {}) }
            : state.selectedDM,
    })),

    joinVoiceChannel: (channel) => set({
        inVoiceChannel: channel,
        view: "voice"
    }),

    leaveVoiceChannel: () => set((state) => ({
        inVoiceChannel: null,
        view: state.view === "voice" ? (state.selectedServer ? "channel" : "friends") : state.view
    })),
    
    reset: () => set({
        view: "friends",
        selectedServer: null,
        selectedChannel: null,
        selectedDM: null,
        inVoiceChannel: null,
        servers: []
    }),
}))