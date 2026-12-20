import { UsersRound } from "lucide-react"
import { useStore } from "../../store/useStore"
import { useFriends, type FriendTab } from "../../store/useFriends"

export const TopFriendsSection = () => {
    const view = useStore((s) => s.view)
    const setView = useStore((s) => s.setView)
    const tab = useFriends((s) => s.tab)
    const setTab = useFriends((s) => s.setTab)
    const pendingCount = useFriends((s) => s.pending.length)

    const goTo = (t: FriendTab) => {
        setTab(t)
        setView("friends")
    }

    const tabClass = (active: boolean) =>
        `h-7 rounded-md px-2.5 text-xs font-medium hover:bg-hover hover:text-fg hover:cursor-pointer transition ${
            active ? "bg-raised text-fg border border-line" : "text-fg-2 border border-transparent"
        }`

    return (
        <div className="h-12 border-b border-line px-4 flex flex-row items-center justify-between gap-3 shrink-0">
            <div className="flex flex-row items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-2 text-fg pr-2 mr-1 border-r border-line shrink-0">
                    <UsersRound size={16} className="text-fg-2" />
                    <p className="text-sm font-semibold tracking-tight">Friends</p>
                </div>

                <button onClick={() => goTo("all")} className={tabClass(view === "friends" && tab === "all")}>
                    All
                </button>

                <button onClick={() => goTo("pending")} className={tabClass(view === "friends" && tab === "pending")}>
                    Pending
                    {pendingCount > 0 && (
                        <span className="ml-1.5 bg-danger text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
                            {pendingCount}
                        </span>
                    )}
                </button>

                <button onClick={() => goTo("outgoing")} className={tabClass(view === "friends" && tab === "outgoing")}>
                    Sent
                </button>

                <button onClick={() => goTo("blocked")} className={tabClass(view === "friends" && tab === "blocked")}>
                    Blocked
                </button>
            </div>

            <button
                onClick={() => setView("request")}
                className="h-7 hover:bg-brand-hover hover:cursor-pointer text-white bg-brand rounded-md px-3 text-xs font-semibold transition shrink-0"
            >
                Add Friend
            </button>
        </div>
    )
}
