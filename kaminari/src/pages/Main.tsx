import ServerList from "../components/server/ServerList";
import { UserRoundPlus, ChevronRight, Plus, Pencil, Volume2 } from "lucide-react";

const textChannels = Array.from({ length: 10 }, () => "general")
const voiceChannels = Array.from({ length: 10 }, () => "General Voice")
export default function Main() {
    return (
        <div className="flex flex-row h-screen bg-gray-900 py-3 pr-3 text-gray-300">
            <ServerList />
            <div className="flex flex-1 rounded-lg border border-gray-800 overflow-hidden">
                <div className="w-44 p-2 flex flex-col overflow-hidden">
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
                                <Plus size={18} />
                            </div>
                            {textChannels.map((channel, index) => (
                                <div key={index} className="flex flex-row gap-2.5 items-center rounded-lg p-1 hover:bg-gray-700 cursor-pointer">
                                    <Pencil size={20} color="#ffffff" />
                                    <p className="text-white text-sm truncate w-3/4">{channel}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4">
                            <div className="w-full flex flex-row justify-between p-2">
                                <p className="text-sm">Voice channels</p>
                                <Plus size={18} />
                            </div>
                            {voiceChannels.map((channel, index) => (
                                <div key={index} className="flex flex-row gap-2.5 items-center rounded-lg p-1 hover:bg-gray-700 cursor-pointer">
                                    <Volume2 size={20} color="#ffffff" />
                                    <p className="text-white text-sm truncate w-3/4">{channel}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="flex-1 bg-gray-800 flex flex-col">
                </div>
            </div>
        </div>
    );
}