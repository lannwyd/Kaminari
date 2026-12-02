import { Mic, MicOff, Headphones, HeadphoneOff, PhoneOff, Volume2 } from "lucide-react"
import { useStore } from "../../store/useStore"
import { useVoice } from "../../store/useVoice"

/** Compact voice status bar shown above MiniProfile during a call. */
export default function VoiceBar() {
    const inVoiceChannel = useStore((s) => s.inVoiceChannel)
    const joinVoiceChannel = useStore((s) => s.joinVoiceChannel)
    const leaveVoiceChannel = useStore((s) => s.leaveVoiceChannel)
    const { channelId, connecting, error, muted, deafened, toggleMute, toggleDeafen } = useVoice()

    if (!inVoiceChannel || (!connecting && !channelId)) return null

    const statusText = connecting
        ? "Connecting..."
        : error === "Reconnecting..."
            ? "Reconnecting..."
            : "Voice Connected"

    const statusColor = connecting || error === "Reconnecting..." ? "text-yellow-400" : "text-green-400"

    return (
        <div className="border-t border-gray-800 bg-gray-900/70 px-2 py-2 flex flex-col gap-1.5 shrink-0">
            <div
                onClick={() => joinVoiceChannel(inVoiceChannel)}
                className="flex flex-row items-center gap-1.5 cursor-pointer hover:bg-gray-800 rounded px-1 py-0.5"
                title="Open voice view"
            >
                <Volume2 size={14} className={`${statusColor} shrink-0`} />
                <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-semibold leading-tight ${statusColor}`}>{statusText}</p>
                    <p className="text-xs text-gray-300 truncate">{inVoiceChannel.name}</p>
                </div>
            </div>

            <div className="flex flex-row items-center justify-between gap-1 px-1">
                <button
                    onClick={toggleMute}
                    title={muted ? "Unmute" : "Mute"}
                    className={`flex-1 py-1 rounded flex items-center justify-center transition ${
                        muted ? "bg-red-500/20 text-red-400" : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                    }`}
                >
                    {muted ? <MicOff size={14} /> : <Mic size={14} />}
                </button>
                <button
                    onClick={toggleDeafen}
                    title={deafened ? "Undeafen" : "Deafen"}
                    className={`flex-1 py-1 rounded flex items-center justify-center transition ${
                        deafened ? "bg-red-500/20 text-red-400" : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                    }`}
                >
                    {deafened ? <HeadphoneOff size={14} /> : <Headphones size={14} />}
                </button>
                <button
                    onClick={leaveVoiceChannel}
                    title="Leave call"
                    className="flex-1 py-1 rounded bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white flex items-center justify-center transition"
                >
                    <PhoneOff size={14} />
                </button>
            </div>
        </div>
    )
}
