import { Mic, Headphones, PhoneOff } from "lucide-react"
import { useStore } from "../../store/useStore"

const VoicePanel = () => {
    const { inVoiceChannel, leaveVoiceChannel } = useStore()

    return (
        <div className="shrink-0 bg-gray-900/50 border-t border-gray-700 p-2 flex flex-col gap-2">
            <div className="flex flex-row items-center justify-between px-1">
                <div>
                    <p className="text-xs text-green-400 font-semibold">Voice Connected</p>
                    <p className="text-xs text-gray-500 truncate">{inVoiceChannel?.name}</p>
                </div>
                <button
                    onClick={leaveVoiceChannel}
                    className="p-1.5 hover:bg-red-500/20 rounded-lg text-red-400 transition"
                >
                    <PhoneOff size={14} />
                </button>
            </div>

            <div className="flex flex-col gap-1">
                {["dali", "ryuk"].map((user, i) => (
                    <div key={i} className="flex flex-row items-center gap-2 px-1 py-0.5">
                        <div className="relative shrink-0">
                            <div className="w-6 h-6 rounded-full bg-gray-600" />
                            <div className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-green-500 border border-gray-800" />
                        </div>
                        <p className="text-xs text-gray-300 truncate">{user}</p>
                    </div>
                ))}
            </div>

            <div className="flex flex-row gap-1 pt-1 border-t border-gray-700">
                <button className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white transition text-xs">
                    <Mic size={14} /> Mute
                </button>
                <button className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white transition text-xs">
                    <Headphones size={14} /> Deafen
                </button>
            </div>
        </div>
    )
}

export default VoicePanel