import { UserRoundPlus, ChevronRight, Plus, X, ScrollText, Volume2 } from "lucide-react";
import { useState } from "react";
import ChannelItem from "./ChannelItem";

const textChannels = Array.from({ length: 10 }, () => "general")
const voiceChannels = Array.from({ length: 5 }, (_, i) => ({
    name: "General Voice",
    users: i === 0 ? ["dali", "ryuk"] : i === 1 ? ["kira"] : []
}))

const CreateChannelModal = ({ type, onClose }: { type: "text" | "voice", onClose: () => void }) => {
    const [name, setName] = useState("")

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">
                        Create {type === "text" ? "Text" : "Voice"} Channel
                    </p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-row items-center gap-3 bg-gray-800 rounded-lg p-3">
                    {type === "text"
                        ? <ScrollText size={20} className="text-gray-400 shrink-0" />
                        : <Volume2 size={20} className="text-gray-400 shrink-0" />
                    }
                    <p className="text-gray-400 text-sm">{type === "text" ? "Text Channel" : "Voice Channel"}</p>
                </div>

                <div>
                    <label className="text-gray-400 text-xs mb-1 block">Channel Name</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={type === "text" ? "new-channel" : "General Voice"}
                        className="w-full bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                </div>

                <div className="flex flex-row gap-2">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onClose}
                        className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition"
                    >
                        Create
                    </button>
                </div>
            </div>
        </div>
    )
}

const ChannelList = () => {
    const [modal, setModal] = useState<"text" | "voice" | null>(null)

    return (
        <>
            {modal && <CreateChannelModal type={modal} onClose={() => setModal(null)} />}
            <div className="w-full flex flex-row justify-between items-center">
                <div className="hover:bg-gray-700 rounded-lg flex justify-start items-center gap-1.5 p-1.5 w-[75%]">
                    <p className="text-sm font-bold truncate w-3/4">long ahh server name</p>
                    <ChevronRight color="#ffffff" className="h-8" />
                </div>
                <div className="p-2.5 flex justify-center items-center hover:bg-gray-700 rounded-xl">
                    <UserRoundPlus color="#ffffff" />
                </div>
            </div>
            <div className="p-px w-[60%] bg-gray-700 my-2 self-center"></div>
            <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
                <div>
                    <div className="w-full flex flex-row justify-between p-2">
                        <p className="text-sm">Text channels</p>
                        <button
                            onClick={() => setModal("text")}
                            className="hover:text-white hover:cursor-pointer text-gray-400 transition"
                        >
                            <Plus size={18} />
                        </button>
                    </div>
                    {textChannels.map((channel, index) => (
                        <ChannelItem key={index} id={String(index)} name={channel} type="text" />
                    ))}
                </div>
                <div className="mt-4">
                    <div className="w-full flex flex-row justify-between p-2">
                        <p className="text-sm">Voice channels</p>
                        <button
                            onClick={() => setModal("voice")}
                            className="hover:text-white text-gray-400 transition hover:cursor-pointer"
                        >
                            <Plus size={18} />
                        </button>
                    </div>
                    {voiceChannels.map((channel, index) => (
                        <ChannelItem key={index} id={String(index)} name={channel.name} type="voice" users={channel.users} />
                    ))}
                </div>
            </div>
        </>
    )
}

export default ChannelList