import { create } from "zustand"
import { Room, RoomEvent, Track, DisconnectReason, isBrowserSupported, type Participant } from "livekit-client"
import { api } from "../lib/api"
import { socket } from "../lib/socket"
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
let aloneTimer: ReturnType<typeof setTimeout> | null = null
const ALONE_TIMEOUT_MS = 15 * 60 * 1000

const clearAloneTimer = () => {
    if (aloneTimer) {
        clearTimeout(aloneTimer)
        aloneTimer = null
    }
}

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
        if (!isBrowserSupported()) {
            set({
                error: "Voice does not work in this window. Use the Windows app, or open Kaminari in Chrome, Edge or Brave.",
                connecting: false,
                channelId: null
            })
            return false
        }
        set({ connecting: true, error: "", channelId })

        try {
            const res = await api.post(`/voice/${channelId}/token`)
            const next = new Room()
            room = next

            const syncAloneTimer = () => {
                if (room !== next) return
                if (snapshot().length <= 1) {
                    if (!aloneTimer) {
                        aloneTimer = setTimeout(() => {
                            aloneTimer = null
                            if (room === next && snapshot().length <= 1) {
                                get().leave()
                                set({ error: "You were alone for 15 minutes, so you left the call." })
                            }
                        }, ALONE_TIMEOUT_MS)
                    }
                } else {
                    clearAloneTimer()
                }
            }

            const refresh = () => {
                if (room !== next) return
                set({ participants: snapshot() })
                syncAloneTimer()
            }

            next.on(RoomEvent.ParticipantConnected, refresh)
            next.on(RoomEvent.ParticipantDisconnected, refresh)
            next.on(RoomEvent.ActiveSpeakersChanged, refresh)
            next.on(RoomEvent.TrackMuted, refresh)
            next.on(RoomEvent.TrackUnmuted, refresh)
            next.on(RoomEvent.LocalTrackPublished, refresh)

            next.on(RoomEvent.Reconnecting, () => {
                if (room === next) set({ error: "Reconnecting..." })
            })

            next.on(RoomEvent.Reconnected, () => {
                if (room === next) set({ error: "" })
            })

            next.on(RoomEvent.AudioPlaybackStatusChanged, () => {
                if (room === next && !next.canPlaybackAudio) {
                    next.startAudio().catch(() => {})
                }
            })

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
                if (room !== next) return
                get().leave()
                if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
                    set({ error: "You joined from another place." })
                }
            })

            await next.connect(res.data.url, res.data.token)
            if (room !== next) {
                next.disconnect()
                return false
            }
            socket.emit("voice:join", channelId)

            if (!next.canPlaybackAudio) {
                await next.startAudio().catch(() => {})
            }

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
            syncAloneTimer()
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
        clearAloneTimer()
        const prevChannelId = get().channelId
        const current = room
        room = null
        if (prevChannelId) socket.emit("voice:leave", prevChannelId)
        audioEls.forEach((el) => el.remove())
        audioEls.clear()
        current?.disconnect()
        set({ channelId: null, participants: [], connecting: false, muted: false, deafened: false, error: "" })
    },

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
