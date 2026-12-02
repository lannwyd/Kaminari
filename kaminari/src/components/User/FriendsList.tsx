import { Search, Check, X } from "lucide-react"
import { useEffect, useState } from "react"
import { TopFriendsSection } from "./TopFriendsSection"
import { useStore } from "../../store/useStore"
import { useFriends, type Friend } from "../../store/useFriends"
import { usePresence } from "../../store/usePresence"
import Avatar from "../Avatar"

const FriendAvatar = ({ src, online }: { src?: string | null; online?: boolean }) => (
    <div className="relative shrink-0">
        <Avatar src={src} size="w-9 h-9" />
        {online !== undefined && (
            <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-surface ${online ? "bg-online" : "bg-fg-muted"}`} />
        )}
    </div>
)

const FriendRow = ({ friend, online, onOpen }: { friend: Friend; online: boolean; onOpen: () => void }) => (
    <div onClick={onOpen} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-hover cursor-pointer">
        <FriendAvatar src={friend.avatar} online={online} />
        <div className="min-w-0">
            <p className="text-sm text-fg font-medium truncate">{friend.username}</p>
            <p className="text-xs text-fg-muted">{online ? "Online" : "Offline"}</p>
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
                <div className="flex flex-row items-center gap-2 bg-field border border-line rounded-lg py-2 px-3 focus-within:ring-2 focus-within:ring-brand">
                    <Search className="w-4 h-4 text-fg-muted shrink-0" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search..."
                        className="bg-transparent text-fg text-sm outline-none w-full placeholder:text-fg-muted"
                    />
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-4 flex flex-col gap-1">
                {tab === "all" ? (
                    <>
                        {friends.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">
                                No friends yet. Click "Add Friend" to start.
                            </p>
                        )}
                        {friends.length > 0 && shownFriends.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">No results</p>
                        )}

                        {online.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Online — {online.length}</p>
                        )}
                        {online.map((f) => (
                            <FriendRow key={f.id} friend={f} online onOpen={() => open(f)} />
                        ))}

                        {offline.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Offline — {offline.length}</p>
                        )}
                        {offline.map((f) => (
                            <FriendRow key={f.id} friend={f} online={false} onOpen={() => open(f)} />
                        ))}
                    </>
                ) : (
                    <>
                        {pending.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">No pending requests</p>
                        )}
                        {pending.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Pending — {shownPending.length}</p>
                        )}
                        {shownPending.map((p) => (
                            <div key={p.id} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-hover">
                                <FriendAvatar src={p.sender.avatar} />
                                <p className="flex-1 text-sm text-fg font-medium truncate">{p.sender.username}</p>
                                <button
                                    onClick={() => accept(p.id)}
                                    title="Accept"
                                    className="p-2 rounded-full bg-field border border-line text-online hover:bg-online hover:text-white hover:border-transparent transition"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    onClick={() => decline(p.id)}
                                    title="Decline"
                                    className="p-2 rounded-full bg-field border border-line text-danger hover:bg-danger hover:text-white hover:border-transparent transition"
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