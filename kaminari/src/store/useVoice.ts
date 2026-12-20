import { create } from "zustand"
import {
    Room,
    RoomEvent,
    Track,
    DisconnectReason,
    isBrowserSupported,
    type Participant,
} from "livekit-client"
import { api } from "../lib/api"
import { socket } from "../lib/socket"
import { useStore } from "./useStore"
import { useToast } from "./useToast"
import { playJoinSound, playLeaveSound, playMuteSound, playUnmuteSound } from "../lib/sounds"

const INPUT_DEVICE_KEY = "voiceInputDevice"
const OUTPUT_DEVICE_KEY = "voiceOutputDevice"

export interface VoiceParticipant {
    id: string
    name: string
    speaking: boolean
    muted: boolean
    cameraOn: boolean
    screenOn: boolean
    isMe: boolean
}

export interface VideoTile {
    key: string
    participantId: string
    name: string
    source: "camera" | "screen"
    track: Track
    isMe: boolean
}

interface VoiceState {
    channelId: string | null
    participants: VoiceParticipant[]
    videoTiles: VideoTile[]
    connecting: boolean
    error: string
    muted: boolean
    deafened: boolean
    cameraOn: boolean
    screenOn: boolean
    inputDeviceId: string
    outputDeviceId: string
    volumes: Record<string, number>
    join: (channelId: string) => Promise<boolean>
    leave: () => void
    toggleMute: () => Promise<void>
    toggleDeafen: () => Promise<void>
    toggleCamera: () => Promise<void>
    toggleScreenShare: () => Promise<void>
    setAudioDevice: (kind: "audioinput" | "audiooutput", deviceId: string) => Promise<void>
    setParticipantVolume: (participantId: string, volume: number) => void
}

let room: Room | null = null
let joinSeq = 0
const audioElsByParticipant = new Map<string, Set<HTMLMediaElement>>()
let aloneTimer: ReturnType<typeof setTimeout> | null = null
let mutedBeforeDeafen = false
const ALONE_TIMEOUT_MS = 15 * 60 * 1000

const clearAloneTimer = () => {
    if (aloneTimer) {
        clearTimeout(aloneTimer)
        aloneTimer = null
    }
}

const getStored = (key: string) => {
    try {
        return localStorage.getItem(key) ?? ""
    } catch {
        return ""
    }
}

const forEachAudioEl = (fn: (el: HTMLMediaElement, participantId: string) => void) => {
    for (const [pid, set] of audioElsByParticipant) {
        for (const el of set) fn(el, pid)
    }
}

const snapshot = (): { participants: VoiceParticipant[]; videoTiles: VideoTile[] } => {
    if (!room) return { participants: [], videoTiles: [] }
    const me = room.localParticipant
    const all: Participant[] = [me, ...room.remoteParticipants.values()]
    const videoTiles: VideoTile[] = []

    const participants = all.map((p) => {
        const isMe = p === me
        for (const pub of p.trackPublications.values()) {
            const track = pub.track
            if (!track || track.kind !== Track.Kind.Video || pub.isMuted) continue
            const isScreen = pub.source === Track.Source.ScreenShare
            videoTiles.push({
                key: `${p.identity}-${pub.source}`,
                participantId: p.identity,
                name: p.name || p.identity,
                source: isScreen ? "screen" : "camera",
                track,
                isMe,
            })
        }

        return {
            id: p.identity,
            name: p.name || p.identity,
            speaking: p.isSpeaking,
            muted: !p.isMicrophoneEnabled,
            cameraOn: p.isCameraEnabled,
            screenOn: p.isScreenShareEnabled,
            isMe,
        }
    })

    return { participants, videoTiles }
}

export const useVoice = create<VoiceState>((set, get) => ({
    channelId: null,
    participants: [],
    videoTiles: [],
    connecting: false,
    error: "",
    muted: false,
    deafened: false,
    cameraOn: false,
    screenOn: false,
    inputDeviceId: getStored(INPUT_DEVICE_KEY),
    outputDeviceId: getStored(OUTPUT_DEVICE_KEY),
    volumes: {},

    join: async (channelId) => {
        if (get().channelId === channelId && (get().connecting || room)) {
            return true
        }
        get().leave()
        if (!isBrowserSupported()) {
            const msg = "Voice does not work in this window. Use the Windows app, or open Kaminari in Chrome, Edge or Brave."
            useStore.getState().leaveVoiceChannel()
            useToast.getState().error(msg)
            set({ error: msg, connecting: false, channelId: null })
            return false
        }
        const seq = ++joinSeq
        set({ connecting: true, error: "", channelId })

        try {
            const res = await api.post(`/voice/${channelId}/token`)
            if (seq !== joinSeq) return false

            const next = new Room()
            room = next

            const syncAloneTimer = () => {
                if (room !== next) return
                if (snapshot().participants.length <= 1) {
                    if (!aloneTimer) {
                        aloneTimer = setTimeout(() => {
                            aloneTimer = null
                            if (room === next && snapshot().participants.length <= 1) {
                                useStore.getState().leaveVoiceChannel()
                                useToast.getState().info("You were alone for 15 minutes, so you left the call.")
                            }
                        }, ALONE_TIMEOUT_MS)
                    }
                } else {
                    clearAloneTimer()
                }
            }

            const refresh = () => {
                if (room !== next) return
                const snap = snapshot()
                set({
                    participants: snap.participants,
                    videoTiles: snap.videoTiles,
                    cameraOn: next.localParticipant.isCameraEnabled,
                    screenOn: next.localParticipant.isScreenShareEnabled,
                })
                syncAloneTimer()
            }

            next.on(RoomEvent.ParticipantConnected, refresh)
            next.on(RoomEvent.ParticipantDisconnected, refresh)
            next.on(RoomEvent.ActiveSpeakersChanged, refresh)
            next.on(RoomEvent.TrackMuted, refresh)
            next.on(RoomEvent.TrackUnmuted, refresh)
            next.on(RoomEvent.LocalTrackPublished, refresh)
            next.on(RoomEvent.LocalTrackUnpublished, refresh)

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

            next.on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
                if (track.kind === Track.Kind.Video) {
                    refresh()
                    return
                }
                if (track.kind !== Track.Kind.Audio) return
                const el = track.attach()
                el.muted = get().deafened
                const vol = get().volumes[participant.identity] ?? 100
                el.volume = Math.max(0, Math.min(1, vol / 100))
                document.body.appendChild(el)

                let setForUser = audioElsByParticipant.get(participant.identity)
                if (!setForUser) {
                    setForUser = new Set()
                    audioElsByParticipant.set(participant.identity, setForUser)
                }
                setForUser.add(el)
            })

            next.on(RoomEvent.TrackUnsubscribed, (track, _pub, participant) => {
                if (track.kind === Track.Kind.Video) {
                    refresh()
                    return
                }
                const setForUser = audioElsByParticipant.get(participant.identity)
                track.detach().forEach((el) => {
                    el.remove()
                    setForUser?.delete(el)
                })
            })

            next.on(RoomEvent.Disconnected, (reason) => {
                if (room !== next) return
                useStore.getState().leaveVoiceChannel()
                if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
                    useToast.getState().info("You joined from another place.")
                }
            })

            await next.connect(res.data.url, res.data.token)
            if (seq !== joinSeq || room !== next) {
                next.disconnect()
                return false
            }
            socket.emit("voice:join", channelId)

            if (!next.canPlaybackAudio) {
                await next.startAudio().catch(() => {})
            }
            if (seq !== joinSeq || room !== next) return false

            if (get().inputDeviceId) {
                await next.switchActiveDevice("audioinput", get().inputDeviceId).catch(() => {})
            }
            if (get().outputDeviceId) {
                await next.switchActiveDevice("audiooutput", get().outputDeviceId).catch(() => {})
            }
            if (seq !== joinSeq || room !== next) return false

            let micOk = true
            try {
                await next.localParticipant.setMicrophoneEnabled(true)
            } catch (e) {
                console.error("mic failed:", e)
                micOk = false
            }
            if (seq !== joinSeq || room !== next) return false

            mutedBeforeDeafen = !micOk
            const snap = snapshot()
            set({
                connecting: false,
                muted: !micOk,
                cameraOn: false,
                screenOn: false,
                error: micOk ? "" : "Microphone not available",
                participants: snap.participants,
                videoTiles: snap.videoTiles,
            })
            playJoinSound()
            syncAloneTimer()
            return true
        } catch (err: any) {
            if (seq !== joinSeq) return false
            console.error("voice join failed:", err)
            const message = err.response?.data?.message ?? err.message ?? "Could not join the voice channel"
            useStore.getState().leaveVoiceChannel()
            get().leave()
            useToast.getState().error(message)
            set({ error: message })
            return false
        }
    },

    leave: () => {
        joinSeq++
        clearAloneTimer()
        mutedBeforeDeafen = false
        const prevChannelId = get().channelId
        const current = room
        room = null
        if (prevChannelId) {
            socket.emit("voice:leave", prevChannelId)
            playLeaveSound()
        }
        forEachAudioEl((el) => el.remove())
        audioElsByParticipant.clear()
        current?.disconnect()
        set({
            channelId: null,
            participants: [],
            videoTiles: [],
            connecting: false,
            muted: false,
            deafened: false,
            cameraOn: false,
            screenOn: false,
            error: "",
        })
    },

    toggleMute: async () => {
        if (!room) return
        const wantMuted = !get().muted
        try {
            await room.localParticipant.setMicrophoneEnabled(!wantMuted)
            if (!wantMuted && get().deafened) {
                forEachAudioEl((el) => { el.muted = false })
                set({ deafened: false })
            }
            mutedBeforeDeafen = wantMuted
            if (wantMuted) playMuteSound()
            else playUnmuteSound()
            const snap = snapshot()
            set({ muted: wantMuted, error: "", participants: snap.participants, videoTiles: snap.videoTiles })
        } catch {
            set({ error: "Microphone not available" })
        }
    },

    toggleDeafen: async () => {
        const deafened = !get().deafened
        forEachAudioEl((el) => { el.muted = deafened })

        if (deafened) {
            mutedBeforeDeafen = get().muted
            set({ deafened: true })
            playMuteSound()
            if (room && !get().muted) {
                try {
                    await room.localParticipant.setMicrophoneEnabled(false)
                    const snap = snapshot()
                    set({ muted: true, participants: snap.participants, videoTiles: snap.videoTiles })
                } catch {
                    // Keep deafened state
                }
            }
        } else {
            set({ deafened: false })
            playUnmuteSound()
            if (room && !mutedBeforeDeafen) {
                try {
                    await room.localParticipant.setMicrophoneEnabled(true)
                    const snap = snapshot()
                    set({ muted: false, participants: snap.participants, videoTiles: snap.videoTiles })
                } catch {
                    set({ error: "Microphone not available" })
                }
            }
        }
    },

    toggleCamera: async () => {
        if (!room) return
        const nextVal = !get().cameraOn
        try {
            await room.localParticipant.setCameraEnabled(nextVal)
            const snap = snapshot()
            set({ cameraOn: nextVal, error: "", participants: snap.participants, videoTiles: snap.videoTiles })
        } catch (err: any) {
            useToast.getState().error(err?.message ?? "Camera not available")
        }
    },

    toggleScreenShare: async () => {
        if (!room) return
        const nextVal = !get().screenOn
        try {
            await room.localParticipant.setScreenShareEnabled(nextVal)
            const snap = snapshot()
            set({ screenOn: nextVal, error: "", participants: snap.participants, videoTiles: snap.videoTiles })
        } catch (err: any) {
            useToast.getState().error(err?.message ?? "Screen sharing was cancelled or is unavailable")
        }
    },

    setAudioDevice: async (kind, deviceId) => {
        try {
            localStorage.setItem(kind === "audioinput" ? INPUT_DEVICE_KEY : OUTPUT_DEVICE_KEY, deviceId)
        } catch {
            // Ignore storage errors
        }
        if (kind === "audioinput") set({ inputDeviceId: deviceId })
        else set({ outputDeviceId: deviceId })

        if (room && deviceId) {
            await room.switchActiveDevice(kind, deviceId).catch((err) => {
                useToast.getState().error(err?.message ?? "Failed to switch audio device")
            })
        }
    },

    setParticipantVolume: (participantId, volume) => {
        const clamped = Math.max(0, Math.min(100, volume))
        const setForUser = audioElsByParticipant.get(participantId)
        if (setForUser) {
            for (const el of setForUser) el.volume = clamped / 100
        }
        set((s) => ({ volumes: { ...s.volumes, [participantId]: clamped } }))
    },
}))
