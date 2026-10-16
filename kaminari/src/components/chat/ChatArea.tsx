import { Send, UsersRound, ScrollText, Search } from "lucide-react";
import MembersList from '../members/MembersList';

interface ChatAreaProps {
    isDM?: boolean
}

const messages = [
    { id: 1, username: "dali", content: "yo so i was thinking about the architecture for the app and i think we should go with a microservices approach but then again for our scale it might be overkill because we literally have like 5 users and spinning up multiple services just adds unnecessary complexity and deployment headaches so maybe a monolith is actually the right call here", time: "8:45 PM" },
    { id: 2, username: "ryuk", content: "bro just build it and stop overthinking", time: "8:46 PM" },
    { id: 3, username: "kira", content: "yeah honestly microservices for 5 users is insane lmao", time: "8:46 PM" },
    { id: 4, username: "dali", content: "you're right honestly", time: "8:47 PM" },
    { id: 5, username: "ryuk", content: "just ship it", time: "8:47 PM" },
    { id: 6, username: "kira", content: "also can we please add dark mode i'm going blind", time: "8:48 PM" },
    { id: 7, username: "dali", content: "bro it's already dark mode what are you on about", time: "8:48 PM" },
    { id: 8, username: "kira", content: "DARKER", time: "8:49 PM" },
    { id: 9, username: "ryuk", content: "💀", time: "8:49 PM" },
    { id: 10, username: "dali", content: "ok one more thing i was also thinking about using websockets for real time but then i saw some people using server sent events and apparently for a chat app websockets are still the way to go especially since we need bidirectional communication for typing indicators and presence", time: "8:52 PM" },
    { id: 11, username: "ryuk", content: "bro i said stop overthinking", time: "8:52 PM" },
    { id: 12, username: "dali", content: "this is valid though", time: "8:53 PM" },
    { id: 13, username: "kira", content: "just use socket.io and call it a day", time: "8:53 PM" },
    { id: 14, username: "dali", content: "yeah that's what i'm doing", time: "8:54 PM" },
    { id: 15, username: "ryuk", content: "so why were you overthinking it", time: "8:54 PM" },
]

const ChatArea = ({ isDM }: ChatAreaProps) => {
    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex flex-row items-center justify-between border-b border-gray-700 p-2 shrink-0">
                <div className="flex flex-row gap-2.5 items-center rounded-lg p-2">
                    <ScrollText size={20} color="#ffffff" />
                    <p className="text-white text-sm">
                        {isDM ? "Direct Message" : "Channel name"}
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    {!isDM && (
                        <div className="p-1.5 bg-gray-800 rounded-lg hover:bg-gray-700 hover:cursor-pointer">
                            <UsersRound />
                        </div>
                    )}
                    <div className="flex flex-row items-center gap-2 bg-gray-900 rounded-lg py-2 px-3 focus-within:ring-2 focus-within:ring-indigo-700">
                        <Search className="w-4 h-4 text-gray-500 shrink-0" />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="bg-transparent text-white text-sm outline-none w-full placeholder-gray-500"
                        />
                    </div>
                </div>
            </div>

            <div className="flex flex-row flex-1 overflow-hidden">
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto no-scrollbar px-4">
                        <div className="flex flex-col justify-center items-center py-6">
                            <p className="text-3xl w-[50%] text-center p-2">
                                {isDM ? "Start of your DM" : "Welcome to channel name"}
                            </p>
                            <p className="text-xl w-[50%] text-center text-gray-400">
                                {isDM ? "Just the two of you" : "abdaw tchaikhou"}
                            </p>
                        </div>
                        <div className="flex flex-row items-center gap-2 py-2">
                            <div className="flex-1 h-px bg-gray-500"></div>
                            <p className="text-xs text-gray-500 whitespace-nowrap">25 october 2025</p>
                            <div className="flex-1 h-px bg-gray-500"></div>
                        </div>
                        <div className="flex flex-col gap-4 pb-4">
                            {messages.map((msg) => (
                                <div key={msg.id} className="flex flex-row">
                                    <div className="w-16 shrink-0">
                                        <div className="h-10 w-10 rounded-full bg-gray-600"></div>
                                    </div>
                                    <div className="flex flex-col gap-0.5 py-0.5">
                                        <div className="flex flex-row items-baseline gap-2">
                                            <p className="text-sm font-semibold">{msg.username}</p>
                                            <p className="text-xs text-gray-500">today at {msg.time}</p>
                                        </div>
                                        <p className="text-sm text-gray-300 leading-relaxed">{msg.content}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="px-4 py-3 shrink-0">
                        <div className="flex flex-row items-center gap-2 bg-gray-700 rounded-xl px-4 py-3">
                            <input
                                type="text"
                                placeholder={isDM ? "Message user" : "Message #general"}
                                className="bg-transparent text-white text-sm outline-none w-full placeholder-gray-500"
                            />
                            <button className="text-gray-400 hover:text-indigo-400 transition">
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                </div>
                {!isDM && <MembersList />}
            </div>
        </div>
    )
}

export default ChatArea