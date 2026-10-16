import { Search } from "lucide-react"
import { TopFriendsSection } from "./TopFriendsSection"
import { useStore } from "../../store/useStore"


const FriendsList = () => {
    const openDM = useStore((s) => s.openDM)
    return (
        <>
            <TopFriendsSection />

            <div className="px-4 pt-4 pb-2 shrink-0">
                <div className="flex flex-row items-center gap-2 bg-gray-900 rounded-lg py-2 px-3 focus-within:ring-2 focus-within:ring-indigo-700">
                    <Search className="w-4 h-4 text-gray-500 shrink-0" />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="bg-transparent text-white text-sm outline-none w-full placeholder-gray-500"
                    />
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-4 flex flex-col gap-1">
                <p className="text-xs text-gray-500 uppercase font-semibold my-2">Online — 5</p>
                {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} onClick={() => openDM({ id: String(i), username: "Username" })} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-gray-700 cursor-pointer">
                        <div className="relative shrink-0">
                            <div className="w-9 h-9 rounded-full bg-gray-600" />
                            <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-800 ${i % 2 === 0 ? "bg-green-500" : "bg-gray-500"}`} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm text-white font-medium truncate">Username</p>
                            <p className="text-xs text-gray-500">{i % 2 === 0 ? "Online" : "Offline"}</p>
                        </div>
                    </div>
                ))}
            </div>
        </>
    )
}

export default FriendsList