import { create } from "zustand"
import { Room, RoomEvent, Track, type Participant } from "livekit-client"
import { api } from "../lib/api"
import { useStore } from "./useStore"
export interface VoiceParticipant {
    id: string
    name: string
    speaking: boolean
    muted: boolean
    isMe: boolean
}

interface VoiceState {
    channelId: string | null
    participants: VoiceParticipant[]
    connecting: boolean
    error: string
    muted: boolean
    deafened: boolean
    join: (channelId: string) => Promise<boolean>
    leave: () => void
    toggleMute: () => Promise<void>
    toggleDeafen: () => void
}

let room: Room | null = null
const audioEls = new Set<HTMLMediaElement>()

const snapshot = (): VoiceParticipant[] => {
    if (!room) return []
    const me = room.localParticipant
    const all: Participant[] = [me, ...room.remoteParticipants.values()]
    return all.map((p) => ({
        id: p.identity,
        name: p.name || p.identity,
        speaking: p.isSpeaking,
        muted: !p.isMicrophoneEnabled,
        isMe: p === me,
    }))
}

export const useVoice = create<VoiceState>((set, get) => ({
    channelId: null,
    participants: [],
    connecting: false,
    error: "",
    muted: false,
    deafened: false,

    join: async (channelId) => {
        get().leave()
        set({ connecting: true, error: "", channelId })

        try {
            const res = await api.post(`/voice/${channelId}/token`)
            const next = new Room()
            room = next

            const refresh = () => {
                if (room === next) set({ participants: snapshot() })
            }

            next.on(RoomEvent.ParticipantConnected, refresh)
            next.on(RoomEvent.ParticipantDisconnected, refresh)
            next.on(RoomEvent.ActiveSpeakersChanged, refresh)
            next.on(RoomEvent.TrackMuted, refresh)
            next.on(RoomEvent.TrackUnmuted, refresh)
            next.on(RoomEvent.LocalTrackPublished, refresh)

            next.on(RoomEvent.TrackSubscribed, (track) => {
                if (track.kind !== Track.Kind.Audio) return
                const el = track.attach()
                el.muted = get().deafened
                document.body.appendChild(el)
                audioEls.add(el)
            })

            next.on(RoomEvent.TrackUnsubscribed, (track) => {
                track.detach().forEach((el) => {
                    el.remove()
                    audioEls.delete(el)
                })
            })

            next.on(RoomEvent.Disconnected, (reason) => {
                console.log("livekit disconnected, reason:", reason)
                if (room === next) get().leave()
            })

            await next.connect(res.data.url, res.data.token)

            let micOk = true
            try {
                await next.localParticipant.setMicrophoneEnabled(true)
            } catch (e) {
                console.error("mic failed:", e)
                micOk = false
            }

            set({
                connecting: false,
                muted: !micOk,
                error: micOk ? "" : "Microphone not available",
                participants: snapshot(),
            })
            return true
        } catch (err: any) {
            console.error("voice join failed:", err)
            const message = err.response?.data?.message ?? err.message ?? "Could not join the voice channel"
            get().leave()
            set({ error: message })
            return false
        }
    },

    leave: () => {
        console.trace("voice leave called")
        const current = room
        room = null 
        audioEls.forEach((el) => el.remove())
        audioEls.clear()
        current?.disconnect()
        set({ channelId: null, participants: [], connecting: false, muted: false, deafened: false, error: "" })    },

    toggleMute: async () => {
        if (!room) return
        const wantMuted = !get().muted
        try {
            await room.localParticipant.setMicrophoneEnabled(!wantMuted)
            set({ muted: wantMuted, error: "", participants: snapshot() })
        } catch {
            set({ error: "Microphone not available" })
        }
    },

    toggleDeafen: () => {
        const deafened = !get().deafened
        audioEls.forEach((el) => { el.muted = deafened })
        set({ deafened })
    },
    
}))
useStore.subscribe((state, prev) => {
    const id = state.inVoiceChannel?.id ?? null
    if (id === (prev.inVoiceChannel?.id ?? null)) return

    if (id) useVoice.getState().join(id)
    else useVoice.getState().leave()
})
