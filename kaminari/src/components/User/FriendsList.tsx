import { Search, Check, X, MessageSquare, UserMinus, Ban, ShieldOff } from "lucide-react"
import { useEffect, useState } from "react"
import { TopFriendsSection } from "./TopFriendsSection"
import { useStore } from "../../store/useStore"
import { useFriends, type Friend } from "../../store/useFriends"
import { usePresence } from "../../store/usePresence"
import { useConnection } from "../../store/useConnection"
import { onServerUrlChange } from "../../lib/api"
import Avatar from "../Avatar"

const FriendAvatar = ({ src, online }: { src?: string | null; online?: boolean }) => (
    <div className="relative shrink-0">
        <Avatar src={src} size="w-9 h-9" />
        {online !== undefined && (
            <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-surface ${online ? "bg-online" : "bg-fg-muted"}`} />
        )}
    </div>
)

const FriendRow = ({
    friend,
    online,
    onOpen,
    onRemove,
    onBlock,
}: {
    friend: Friend
    online: boolean
    onOpen: () => void
    onRemove: () => void
    onBlock: () => void
}) => (
    <div
        onClick={onOpen}
        className="group flex flex-row items-center justify-between gap-3 p-2 rounded-lg hover:bg-hover cursor-pointer"
    >
        <div className="flex items-center gap-3 min-w-0">
            <FriendAvatar src={friend.avatar} online={online} />
            <div className="min-w-0">
                <p className="text-sm text-fg font-medium truncate">{friend.username}</p>
                <p className="text-xs text-fg-muted">{online ? "Online" : "Offline"}</p>
            </div>
        </div>
        <div className="hidden group-hover:flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
                type="button"
                onClick={onOpen}
                title="Message"
                className="p-1.5 rounded-lg bg-field border border-line text-fg-2 hover:text-fg cursor-pointer"
            >
                <MessageSquare size={14} />
            </button>
            <button
                type="button"
                onClick={onRemove}
                title="Remove friend"
                className="p-1.5 rounded-lg bg-field border border-line text-fg-2 hover:text-danger cursor-pointer"
            >
                <UserMinus size={14} />
            </button>
            <button
                type="button"
                onClick={onBlock}
                title="Block user"
                className="p-1.5 rounded-lg bg-field border border-line text-fg-2 hover:text-danger cursor-pointer"
            >
                <Ban size={14} />
            </button>
        </div>
    </div>
)

const FriendsList = () => {
    const openDM = useStore((s) => s.openDM)
    const { friends, pending, outgoing, blocked, tab, load, accept, decline, remove, block, unblock } = useFriends()
    const onlineIds = usePresence((s) => s.onlineIds)
    const syncVersion = useConnection((s) => s.syncVersion)
    const [query, setQuery] = useState("")

    useEffect(() => {
        load()
        return onServerUrlChange(load)
    }, [syncVersion])

    const q = query.trim().toLowerCase()
    const matches = (name: string) => name.toLowerCase().includes(q)

    const shownFriends = friends.filter((f) => matches(f.username))
    const online = shownFriends.filter((f) => onlineIds.includes(f.id))
    const offline = shownFriends.filter((f) => !onlineIds.includes(f.id))
    const shownPending = pending.filter((p) => matches(p.sender.username))
    const shownOutgoing = outgoing.filter((o) => matches(o.receiver.username))
    const shownBlocked = blocked.filter((b) => matches(b.user.username))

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
                {tab === "all" && (
                    <>
                        {friends.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">
                                No friends yet. Click &quot;Add Friend&quot; to start.
                            </p>
                        )}
                        {friends.length > 0 && shownFriends.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">No results</p>
                        )}

                        {online.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Online — {online.length}</p>
                        )}
                        {online.map((f) => (
                            <FriendRow
                                key={f.id}
                                friend={f}
                                online
                                onOpen={() => open(f)}
                                onRemove={() => void remove(f.friendshipId)}
                                onBlock={() => void block(f.id)}
                            />
                        ))}

                        {offline.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Offline — {offline.length}</p>
                        )}
                        {offline.map((f) => (
                            <FriendRow
                                key={f.id}
                                friend={f}
                                online={false}
                                onOpen={() => open(f)}
                                onRemove={() => void remove(f.friendshipId)}
                                onBlock={() => void block(f.id)}
                            />
                        ))}
                    </>
                )}

                {tab === "pending" && (
                    <>
                        {pending.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">No pending requests</p>
                        )}
                        {pending.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Incoming — {shownPending.length}</p>
                        )}
                        {shownPending.map((p) => (
                            <div key={p.id} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-hover">
                                <FriendAvatar src={p.sender.avatar} />
                                <p className="flex-1 text-sm text-fg font-medium truncate">{p.sender.username}</p>
                                <button
                                    onClick={() => void accept(p.id)}
                                    title="Accept"
                                    className="p-2 rounded-full bg-field border border-line text-online hover:bg-online hover:text-white hover:border-transparent transition cursor-pointer"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    onClick={() => void decline(p.id)}
                                    title="Decline"
                                    className="p-2 rounded-full bg-field border border-line text-danger hover:bg-danger hover:text-white hover:border-transparent transition cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}
                    </>
                )}

                {tab === "outgoing" && (
                    <>
                        {outgoing.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">No sent friend requests</p>
                        )}
                        {outgoing.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Sent — {shownOutgoing.length}</p>
                        )}
                        {shownOutgoing.map((o) => (
                            <div key={o.id} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-hover">
                                <FriendAvatar src={o.receiver.avatar} />
                                <p className="flex-1 text-sm text-fg font-medium truncate">{o.receiver.username}</p>
                                <button
                                    onClick={() => void decline(o.id)}
                                    title="Cancel request"
                                    className="px-2.5 py-1 rounded-lg bg-field border border-line text-xs text-fg-2 hover:text-danger transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                            </div>
                        ))}
                    </>
                )}

                {tab === "blocked" && (
                    <>
                        {blocked.length === 0 && (
                            <p className="text-sm text-fg-muted text-center mt-6">No blocked users</p>
                        )}
                        {blocked.length > 0 && (
                            <p className="text-xs text-fg-muted uppercase font-semibold my-2">Blocked — {shownBlocked.length}</p>
                        )}
                        {shownBlocked.map((b) => (
                            <div key={b.id} className="flex flex-row items-center gap-3 p-2 rounded-lg hover:bg-hover">
                                <FriendAvatar src={b.user.avatar} />
                                <p className="flex-1 text-sm text-fg font-medium truncate">{b.user.username}</p>
                                <button
                                    onClick={() => void unblock(b.id)}
                                    title="Unblock"
                                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-field border border-line text-xs text-fg-2 hover:text-fg transition cursor-pointer"
                                >
                                    <ShieldOff size={13} /> Unblock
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
