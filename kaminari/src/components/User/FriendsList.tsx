import { Search, Check, X } from "lucide-react"
import { useEffect, useState } from "react"
import { TopFriendsSection } from "./TopFriendsSection"
import { useStore } from "../../store/useStore"
import { useFriends, type Friend } from "../../store/useFriends"
import { usePresence } from "../../store/usePresence"

const Avatar = ({ src, online }: { src?: string | null; online?: boolean }) => (
    <div className="relative shrink-0">
        {src
            ? <img src={src} alt="" className="w-9 h-9 rounded-full object-cover" />
            : <div className="w-9 h-9 rounded-full bg-gray-600" />
        }
        {online !== undefined && (
            <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-800 ${online ? "bg-green-500" : "bg-gray-500"}`} />
        )}
    </div>
)

const FriendRow = ({ friend, online, onOpen }: { friend: Friend; online: boolean; onOpen: () => void }) => (
    <div onClick={onOpen} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-gray-700 cursor-pointer">
        <Avatar src={friend.avatar} online={online} />
        <div className="min-w-0">
            <p className="text-sm text-white font-medium truncate">{friend.username}</p>
            <p className="text-xs text-gray-500">{online ? "Online" : "Offline"}</p>
        </div>
    </div>
)

const FriendsList = () => {
    const openDM = useStore((s) => s.openDM)
    const { friends, pending, tab, load, accept, decline } = useFriends()
    const onlineIds = usePresence((s) => s.onlineIds)
    const [query, setQuery] = useState("")

    useEffect(() => { load() }, [])

    const q = query.trim().toLowerCase()
    const matches = (name: string) => name.toLowerCase().includes(q)

    const shownFriends = friends.filter((f) => matches(f.username))
    const online = shownFriends.filter((f) => onlineIds.includes(f.id))
    const offline = shownFriends.filter((f) => !onlineIds.includes(f.id))
    const shownPending = pending.filter((p) => matches(p.sender.username))

    const open = (f: Friend) => openDM({ id: f.id, username: f.username, avatar: f.avatar ?? undefined })

    return (
        <>
            <TopFriendsSection />

            <div className="px-4 pt-4 pb-2 shrink-0">
                <div className="flex flex-row items-center gap-2 bg-gray-900 rounded-lg py-2 px-3 focus-within:ring-2 focus-within:ring-indigo-700">
                    <Search className="w-4 h-4 text-gray-500 shrink-0" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search..."
                        className="bg-transparent text-white text-sm outline-none w-full placeholder-gray-500"
                    />
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-4 flex flex-col gap-1">
                {tab === "all" ? (
                    <>
                        {friends.length === 0 && (
                            <p className="text-sm text-gray-500 text-center mt-6">
                                No friends yet. Click "Add Friend" to start.
                            </p>
                        )}
                        {friends.length > 0 && shownFriends.length === 0 && (
                            <p className="text-sm text-gray-500 text-center mt-6">No results</p>
                        )}

                        {online.length > 0 && (
                            <p className="text-xs text-gray-500 uppercase font-semibold my-2">Online — {online.length}</p>
                        )}
                        {online.map((f) => (
                            <FriendRow key={f.id} friend={f} online onOpen={() => open(f)} />
                        ))}

                        {offline.length > 0 && (
                            <p className="text-xs text-gray-500 uppercase font-semibold my-2">Offline — {offline.length}</p>
                        )}
                        {offline.map((f) => (
                            <FriendRow key={f.id} friend={f} online={false} onOpen={() => open(f)} />
                        ))}
                    </>
                ) : (
                    <>
                        {pending.length === 0 && (
                            <p className="text-sm text-gray-500 text-center mt-6">No pending requests</p>
                        )}
                        {pending.length > 0 && (
                            <p className="text-xs text-gray-500 uppercase font-semibold my-2">Pending — {shownPending.length}</p>
                        )}
                        {shownPending.map((p) => (
                            <div key={p.id} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-gray-700">
                                <Avatar src={p.sender.avatar} />
                                <p className="flex-1 text-sm text-white font-medium truncate">{p.sender.username}</p>
                                <button
                                    onClick={() => accept(p.id)}
                                    title="Accept"
                                    className="p-2 rounded-full bg-gray-900 text-green-400 hover:bg-green-600 hover:text-white transition"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    onClick={() => decline(p.id)}
                                    title="Decline"
                                    className="p-2 rounded-full bg-gray-900 text-red-400 hover:bg-red-600 hover:text-white transition"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </>
    )
}

export default FriendsList