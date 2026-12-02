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

    const statusColor = connecting || error === "Reconnecting..." ? "text-brand-text" : "text-online"

    return (
        <div className="border-t border-line bg-base/70 px-2 py-2 flex flex-col gap-1.5 shrink-0">
            <div
                onClick={() => joinVoiceChannel(inVoiceChannel)}
                className="flex flex-row items-center gap-1.5 cursor-pointer hover:bg-hover rounded px-1 py-0.5"
                title="Open voice view"
            >
                <Volume2 size={14} className={`${statusColor} shrink-0`} />
                <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-semibold leading-tight ${statusColor}`}>{statusText}</p>
                    <p className="text-xs text-fg-2 truncate">{inVoiceChannel.name}</p>
                </div>
            </div>

            <div className="flex flex-row items-center justify-between gap-1 px-1">
                <button
                    onClick={toggleMute}
                    title={muted ? "Unmute" : "Mute"}
                    className={`flex-1 py-1 rounded flex items-center justify-center transition ${
                        muted ? "bg-danger/20 text-danger" : "bg-surface text-fg-2 hover:bg-hover hover:text-fg"
                    }`}
                >
                    {muted ? <MicOff size={14} /> : <Mic size={14} />}
                </button>
                <button
                    onClick={toggleDeafen}
                    title={deafened ? "Undeafen" : "Deafen"}
                    className={`flex-1 py-1 rounded flex items-center justify-center transition ${
                        deafened ? "bg-danger/20 text-danger" : "bg-surface text-fg-2 hover:bg-hover hover:text-fg"
                    }`}
                >
                    {deafened ? <HeadphoneOff size={14} /> : <Headphones size={14} />}
                </button>
                <button
                    onClick={leaveVoiceChannel}
                    title="Leave call"
                    className="flex-1 py-1 rounded bg-danger/20 hover:bg-danger text-danger hover:text-white flex items-center justify-center transition"
                >
                    <PhoneOff size={14} />
                </button>
            </div>
        </div>
    )
}
