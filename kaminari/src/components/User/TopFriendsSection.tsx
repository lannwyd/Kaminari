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
        `h-9 rounded-lg px-2.5 text-sm hover:bg-hover hover:text-fg hover:cursor-pointer transition ${active ? "bg-brand-soft text-fg" : "text-fg-2"}`

    return (
        <div className="flex flex-row p-1 items-center justify-between border-b-2 border-line shrink-0">
            <div className="w-full gap-1.5 flex flex-row justify-between items-center p-1.5">
                <div className="flex flex-row gap-1.5 items-center flex-wrap">
                    <div className="flex items-center gap-2 flex-row text-fg mr-1">
                        <UsersRound className="h-7" />
                        <p className="text-sm font-semibold">Friends</p>
                        <div className="w-1 h-1 bg-fg-muted rounded-[50%]"></div>
                    </div>

                    <button onClick={() => goTo("all")} className={tabClass(view === "friends" && tab === "all")}>
                        All
                    </button>

                    <button onClick={() => goTo("pending")} className={tabClass(view === "friends" && tab === "pending")}>
                        Pending
                        {pendingCount > 0 && (
                            <span className="ml-1.5 bg-danger text-white text-[11px] rounded-full px-1.5 py-0.5">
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
                    className="h-9 hover:bg-brand-hover hover:cursor-pointer text-white bg-brand rounded-lg px-3 text-sm transition shrink-0"
                >
                    Add Friend
                </button>
            </div>
        </div>
    )
}
