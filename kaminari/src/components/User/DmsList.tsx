import { UsersRound, Plus } from "lucide-react"
import { useEffect } from "react"
import { useStore } from "../../store/useStore"
import { useDms } from "../../store/useDms"
import { useUnread } from "../../store/useUnread"
import { onServerUrlChange } from "../../lib/api"
import Avatar from "../Avatar"

const DmsList = () => {
    const openDM = useStore((s) => s.openDM)
    const setView = useStore((s) => s.setView)
    const view = useStore((s) => s.view)
    const selectedDM = useStore((s) => s.selectedDM)
    const conversations = useDms((s) => s.conversations)
    const unreadDms = useUnread((s) => s.dms)
    const load = useDms((s) => s.load)

    useEffect(() => {
        load()
        return onServerUrlChange(load)
    }, [])

    return (
        <>
            <div className=" rounded-lg flex justify-start items-center gap-2 px-2 pt-4 w-full shrink-0">
                <UsersRound className="h-8 text-fg" />
                <p className="text-lg text-fg">Friends</p>
            </div>
            <div className="p-px w-[60%] bg-line my-3 mx-auto shrink-0"></div>

            <div className="w-full flex flex-row items-center justify-between px-2 shrink-0">
                <p className="text-sm text-fg-2">Direct Messages</p>
                <button
                    type="button"
                    onClick={() => setView("friends")}
                    title="Find a friend"
                    className="text-fg-2 hover:text-fg cursor-pointer transition"
                >
                    <Plus size={16} />
                </button>
            </div>

            <div id="friends-list" className="flex-1 min-h-0 overflow-y-auto no-scrollbar w-full pt-1">
                {conversations.length === 0 && (
                    <p className="text-xs text-fg-muted text-center mt-4 px-2">
                        No conversations yet. Click a friend to say hi.
                    </p>
                )}

                {conversations.map(({ user, lastMessage }) => {
                    const active = view === "dm" && selectedDM?.id === user.id
                    const unread = unreadDms[user.id] ?? 0
                    return (
                        <div
                            key={user.id}
                            onClick={() => openDM({ id: user.id, username: user.username, avatar: user.avatar })}
                            className={`w-full flex flex-row hover:cursor-pointer rounded-lg py-1.5 px-2 items-center justify-start gap-2 mt-2 ${active ? "bg-brand-soft" : "hover:bg-hover"}`}
                        >
                            <Avatar src={user.avatar} size="w-8 h-8 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm text-fg">{user.username}</p>
                                <p className="truncate text-xs text-fg-muted">{lastMessage.content}</p>
                            </div>
                            {unread > 0 && !active && (
                                <span className="bg-danger text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none shrink-0">
                                    {unread > 99 ? "99+" : unread}
                                </span>
                            )}
                        </div>
                    )
                })}
            </div>
        </>
    )
}

export default DmsList