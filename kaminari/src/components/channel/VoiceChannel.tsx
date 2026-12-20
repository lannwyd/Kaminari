import { useState, useEffect, useRef } from "react";
import { Volume2, Mic, MicOff, Headphones, HeadphoneOff, Video, VideoOff, MonitorUp, PhoneOff, Volume1 } from "lucide-react";
import { useStore } from "../../store/useStore";
import { useVoice, type VideoTile } from "../../store/useVoice";
import { useMembers } from "../../store/useMembers";
import { useAuth } from "../../store/useAuth";
import Avatar from "../Avatar";

const useIsLarge = () => {
    const query = "(min-width: 1024px)"
    const [isLarge, setIsLarge] = useState(() => window.matchMedia(query).matches)

    useEffect(() => {
        const mq = window.matchMedia(query)
        const onChange = (e: MediaQueryListEvent) => setIsLarge(e.matches)
        mq.addEventListener("change", onChange)
        return () => mq.removeEventListener("change", onChange)
    }, [])

    return isLarge
}

const VideoSurface = ({ tile, className = "" }: { tile: VideoTile; className?: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null)

    useEffect(() => {
        const el = videoRef.current
        if (!el) return
        tile.track.attach(el)
        return () => {
            tile.track.detach(el)
        }
    }, [tile.track])

    return (
        <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-contain bg-black rounded-xl ${className}`}
        />
    )
}

const VoiceChat = () => {
    const channel = useStore((s) => s.inVoiceChannel)
    const leaveVoiceChannel = useStore((s) => s.leaveVoiceChannel)
    const members = useMembers((s) => s.members)
    const me = useAuth((s) => s.user)

    const {
        participants,
        videoTiles,
        connecting,
        error,
        muted,
        deafened,
        cameraOn,
        screenOn,
        volumes,
        toggleMute,
        toggleDeafen,
        toggleCamera,
        toggleScreenShare,
        setParticipantVolume,
    } = useVoice()

    const [focusedKey, setFocusedKey] = useState<string | null>(null)
    const [volumeFor, setVolumeFor] = useState<string | null>(null)

    const isLarge = useIsLarge()
    const limit = isLarge ? 9 : 4
    const hasOverflow = participants.length > limit
    const visible = hasOverflow ? participants.slice(0, limit - 1) : participants
    const hiddenCount = participants.length - visible.length

    const focusedTile = videoTiles.find((t) => t.key === focusedKey) ?? null

    const getAvatar = (participantId: string, isMe: boolean) => {
        if (isMe) return me?.avatar
        return members.find((m) => m.user.id === participantId)?.user.avatar
    }

    const controlClass = (active: boolean, activeStyle = "bg-danger/20 text-danger") =>
        `p-3 rounded-full transition cursor-pointer ${active ? activeStyle : "bg-hover text-fg-2 hover:bg-line hover:text-fg"}`

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex flex-row items-center justify-between border-b border-line p-2 shrink-0">
                <div className="flex flex-row gap-2.5 items-center rounded-lg p-2">
                    <Volume2 size={20} className="text-fg" />
                    <p className="text-fg text-sm">{channel?.name ?? "Voice channel"}</p>
                </div>
                {connecting && <p className="text-xs text-fg-2 px-2">Connecting...</p>}
            </div>

            {error && (
                <p className="mx-4 mt-3 text-sm text-danger bg-danger/10 rounded-lg px-3 py-2 shrink-0">
                    {error}
                </p>
            )}

            <div className="flex-1 min-h-0 overflow-hidden p-4 flex flex-col gap-3">
                {focusedTile && (
                    <div
                        onClick={() => setFocusedKey(null)}
                        title="Click to exit focus"
                        className="relative flex-1 min-h-0 bg-black rounded-xl overflow-hidden cursor-pointer ring-1 ring-line"
                    >
                        <VideoSurface tile={focusedTile} />
                        <div className="absolute bottom-2 left-2 bg-surface/85 border border-line rounded-lg px-2.5 py-1 text-xs text-fg">
                            {focusedTile.name} ({focusedTile.source === "screen" ? "Screen" : "Camera"}) · Click to minimize
                        </div>
                    </div>
                )}

                <div className={`${focusedTile ? "h-32 shrink-0 flex gap-3 overflow-x-auto no-scrollbar" : "h-full grid grid-cols-2 grid-rows-2 lg:grid-cols-3 lg:grid-rows-3 gap-3"}`}>
                    {videoTiles
                        .filter((t) => t.key !== focusedTile?.key && t.source === "screen")
                        .map((tile) => (
                            <div
                                key={tile.key}
                                onClick={() => setFocusedKey(tile.key)}
                                className={`relative min-h-0 bg-black rounded-xl overflow-hidden cursor-pointer ring-1 ring-line ${focusedTile ? "w-52 shrink-0 h-full" : ""}`}
                            >
                                <VideoSurface tile={tile} />
                                <div className="absolute bottom-2 left-2 bg-surface/85 border border-line rounded-lg px-2 py-0.5 text-xs text-fg">
                                    {tile.name}&apos;s screen
                                </div>
                            </div>
                        ))}

                    {visible.map((p) => {
                        const camTile = videoTiles.find(
                            (t) => t.participantId === p.id && t.source === "camera" && t.key !== focusedTile?.key
                        )
                        const avatar = getAvatar(p.id, p.isMe)
                        const vol = volumes[p.id] ?? 100

                        return (
                            <div
                                key={p.id}
                                onClick={() => camTile && setFocusedKey(camTile.key)}
                                className={`relative min-h-0 bg-base rounded-xl flex items-center justify-center ring-2 transition overflow-hidden ${
                                    p.speaking ? "ring-brand" : "ring-transparent"
                                } ${focusedTile ? "w-44 shrink-0 h-full" : ""} ${camTile ? "cursor-pointer" : ""}`}
                            >
                                {camTile ? (
                                    <VideoSurface tile={camTile} className="object-cover" />
                                ) : avatar ? (
                                    <Avatar src={avatar} size="h-14 w-14" />
                                ) : (
                                    <div className="h-14 w-14 rounded-full bg-hover flex items-center justify-center text-lg text-fg font-semibold">
                                        {p.name.slice(0, 1).toUpperCase()}
                                    </div>
                                )}

                                <div className="absolute bottom-2 left-2 flex flex-row items-center gap-1.5 bg-surface/85 border border-line rounded-lg px-2 py-1">
                                    {p.muted && <MicOff size={12} className="text-danger" />}
                                    <p className="text-xs text-fg">{p.name}{p.isMe ? " (you)" : ""}</p>
                                </div>

                                {!p.isMe && (
                                    <div
                                        className="absolute top-2 right-2"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setVolumeFor((prev) => (prev === p.id ? null : p.id))}
                                            title={`Volume: ${vol}%`}
                                            className="p-1.5 rounded-lg bg-surface/80 border border-line text-fg-2 hover:text-fg cursor-pointer"
                                        >
                                            <Volume1 size={13} />
                                        </button>
                                        {volumeFor === p.id && (
                                            <div className="absolute right-0 top-full mt-1 bg-raised border border-line rounded-lg p-2.5 shadow-xl w-36 z-20">
                                                <p className="text-[11px] text-fg-2 mb-1">Volume: {vol}%</p>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={100}
                                                    value={vol}
                                                    onChange={(e) => setParticipantVolume(p.id, Number(e.target.value))}
                                                    className="w-full accent-brand cursor-pointer"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}

                    {hasOverflow && (
                        <div className="min-h-0 bg-base rounded-xl flex flex-col items-center justify-center gap-1">
                            <p className="text-3xl text-fg-2 leading-none">...</p>
                            <p className="text-sm text-fg-2">+{hiddenCount} more</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-row items-center justify-center gap-3 px-4 py-3 shrink-0">
                <button onClick={() => void toggleMute()} title={muted ? "Unmute" : "Mute"} className={controlClass(muted)}>
                    {muted ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
                <button onClick={() => void toggleDeafen()} title={deafened ? "Undeafen" : "Deafen"} className={controlClass(deafened)}>
                    {deafened ? <HeadphoneOff size={20} /> : <Headphones size={20} />}
                </button>
                <button
                    onClick={() => void toggleCamera()}
                    title={cameraOn ? "Turn off camera" : "Turn on camera"}
                    className={controlClass(cameraOn, "bg-brand text-white")}
                >
                    {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
                </button>
                <button
                    onClick={() => void toggleScreenShare()}
                    title={screenOn ? "Stop sharing screen" : "Share screen"}
                    className={controlClass(screenOn, "bg-brand text-white")}
                >
                    <MonitorUp size={20} />
                </button>
                <button
                    onClick={leaveVoiceChannel}
                    title="Leave"
                    className="p-3 rounded-full bg-danger text-white hover:opacity-90 transition cursor-pointer"
                >
                    <PhoneOff size={20} />
                </button>
            </div>
        </div>
    )
}

export default VoiceChat
