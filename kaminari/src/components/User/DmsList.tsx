import { UsersRound, Plus } from "lucide-react"
import { useEffect } from "react"
import { useStore } from "../../store/useStore"
import { useDms } from "../../store/useDms"
import { useUnread } from "../../store/useUnread"
import { useConnection } from "../../store/useConnection"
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
    const syncVersion = useConnection((s) => s.syncVersion)

    useEffect(() => {
        load()
        return onServerUrlChange(load)
    }, [syncVersion])

    return (
        <>
            <div className="h-12 border-b border-line flex items-center gap-2.5 px-3.5 shrink-0">
                <UsersRound size={17} className="text-fg-2 shrink-0" />
                <p className="text-sm font-semibold tracking-tight text-fg">Home</p>
            </div>

            <div className="w-full flex flex-row items-center justify-between px-3.5 pt-3.5 pb-1.5 shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">Direct Messages</p>
                <button
                    type="button"
                    onClick={() => setView("friends")}
                    title="Find a friend"
                    className="text-fg-muted hover:text-fg cursor-pointer transition"
                >
                    <Plus size={15} />
                </button>
            </div>

            <div id="friends-list" className="flex-1 min-h-0 overflow-y-auto px-2 pb-2">
                {conversations.length === 0 && (
                    <p className="text-xs text-fg-muted text-center mt-6 px-3 leading-relaxed">
                        No conversations yet. Click a friend to start chatting.
                    </p>
                )}

                {conversations.map(({ user, lastMessage }) => {
                    const active = view === "dm" && selectedDM?.id === user.id
                    const unread = unreadDms[user.id] ?? 0
                    return (
                        <div
                            key={user.id}
                            onClick={() => openDM({ id: user.id, username: user.username, avatar: user.avatar })}
                            className={`w-full flex flex-row hover:cursor-pointer rounded-lg py-1.5 px-2 items-center justify-start gap-2.5 mt-0.5 transition ${active ? "bg-brand-soft text-fg" : "hover:bg-hover"}`}
                        >
                            <Avatar src={user.avatar} size="w-8 h-8 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <p className={`truncate text-sm ${active ? "font-semibold text-fg" : "font-medium text-fg-2"}`}>{user.username}</p>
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
