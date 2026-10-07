import ChatArea from "../components/chat/ChatArea";
import ServerList from "../components/server/ServerList";
import { UsersRound, Search } from "lucide-react"

export default function Main() {
    return (
        <div className="flex flex-row h-screen bg-gray-900 py-3 pr-3 text-gray-300">
            <ServerList />
            <div className="flex flex-1 rounded-lg border border-gray-800 overflow-hidden">
                <ChatArea />
                <div className="flex-1 bg-gray-800 flex flex-col">
                    <div className="flex flex-row p-2 items-center justify-between border-b-2 border-gray-600">
                        <div className="gap-1.5 flex flex-row items-center p-1.5">
                            <UsersRound className="h-8" />
                            <p>Friends</p>
                            <div className="w-1 h-1 bg-gray-400 rounded-[50%]"></div>
                        </div>
                        <button className="h-10 bg-indigo-700 rounded-lg px-3">
                            Add Friend
                        </button>
                    </div>
                    <div className="p-3 flex flex-col gap-4 flex-1 overflow-hidden">
                        <div className="flex flex-row items-center gap-2 bg-gray-900 rounded-lg py-2 px-3 focus-within:ring-2 focus-within:ring-indigo-700">
                            <Search className="w-4 h-4 text-gray-500 shrink-0" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="bg-transparent text-white text-sm outline-none w-full placeholder-gray-500"
                            />
                        </div>
                        <div className="px-3 flex flex-col gap-1 overflow-y-auto flex-1 no-scrollbar">
                            <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Online — 2</p>
                            {Array.from({ length: 10 }).map((_, index) => (
                                <div key={index} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-gray-700 cursor-pointer">
                                    <div className="relative">
                                        <div className="w-9 h-9 rounded-full bg-gray-600" />
                                        <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-800 ${index % 2 === 0 ? "bg-green-500" : "bg-gray-500"
                                            }`} />
                                    </div>
                                    <div>
                                        <p className="text-sm text-white font-medium">Username</p>
                                        <p className="text-xs text-gray-500">{index % 2 === 0 ? "Online" : "Offline"}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}