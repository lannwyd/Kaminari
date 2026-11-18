import { useState, useEffect } from "react";
import { Volume2, Mic, MicOff, Headphones, HeadphoneOff, Video, MonitorUp, PhoneOff } from "lucide-react";
import { useStore } from "../../store/useStore";
import { useVoice } from "../../store/useVoice";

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

const VoiceChat = () => {
    const channel = useStore((s) => s.inVoiceChannel)
    const leaveVoiceChannel = useStore((s) => s.leaveVoiceChannel)

    const { participants, connecting, error, muted, deafened, toggleMute, toggleDeafen } = useVoice()

    const isLarge = useIsLarge()
    const limit = isLarge ? 9 : 4
    const hasOverflow = participants.length > limit
    const visible = hasOverflow ? participants.slice(0, limit - 1) : participants
    const hiddenCount = participants.length - visible.length

    const controlClass = (active: boolean) =>
        `p-3 rounded-full transition ${active ? "bg-red-500/20 text-red-400" : "bg-gray-700 text-gray-300 hover:bg-gray-600"}`

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex flex-row items-center justify-between border-b border-gray-700 p-2 shrink-0">
                <div className="flex flex-row gap-2.5 items-center rounded-lg p-2">
                    <Volume2 size={20} color="#ffffff" />
                    <p className="text-white text-sm">{channel?.name ?? "Voice channel"}</p>
                </div>
                {connecting && <p className="text-xs text-gray-400 px-2">Connecting...</p>}
            </div>

            {error && (
                <p className="mx-4 mt-3 text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2 shrink-0">
                    {error}
                </p>
            )}

            <div className="flex-1 min-h-0 overflow-hidden p-4">
                <div className="h-full grid grid-cols-2 grid-rows-2 lg:grid-cols-3 lg:grid-rows-3 gap-3">
                    {visible.map((p) => (
                        <div
                            key={p.id}
                            className={`relative min-h-0 bg-gray-900 rounded-xl flex items-center justify-center ring-2 transition ${p.speaking ? "ring-indigo-600" : "ring-transparent"}`}
                        >
                            <div className="h-14 w-14 rounded-full bg-gray-600 flex items-center justify-center text-lg text-white font-semibold">
                                {p.name.slice(0, 1).toUpperCase()}
                            </div>
                            <div className="absolute bottom-2 left-2 flex flex-row items-center gap-1.5 bg-gray-800/80 rounded-lg px-2 py-1">
                                {p.muted && <MicOff size={12} className="text-red-400" />}
                                <p className="text-xs text-white">{p.name}{p.isMe ? " (you)" : ""}</p>
                            </div>
                        </div>
                    ))}
                    {hasOverflow && (
                        <div className="min-h-0 bg-gray-900 rounded-xl flex flex-col items-center justify-center gap-1">
                            <p className="text-3xl text-gray-400 leading-none">...</p>
                            <p className="text-sm text-gray-400">+{hiddenCount} more</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-row items-center justify-center gap-3 px-4 py-3 shrink-0">
                <button onClick={toggleMute} title={muted ? "Unmute" : "Mute"} className={controlClass(muted)}>
                    {muted ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
                <button onClick={toggleDeafen} title={deafened ? "Undeafen" : "Deafen"} className={controlClass(deafened)}>
                    {deafened ? <HeadphoneOff size={20} /> : <Headphones size={20} />}
                </button>
                <button disabled title="Coming later" className={`${controlClass(false)} opacity-40 cursor-not-allowed`}>
                    <Video size={20} />
                </button>
                <button disabled title="Coming later" className={`${controlClass(false)} opacity-40 cursor-not-allowed`}>
                    <MonitorUp size={20} />
                </button>
                <button
                    onClick={leaveVoiceChannel}
                    title="Leave"
                    className="p-3 rounded-full bg-red-500 text-white hover:bg-red-600 transition"
                >
                    <PhoneOff size={20} />
                </button>
            </div>
        </div>
    )
}

export default VoiceChat