import { UsersRound } from "lucide-react"
import { useStore } from "../../store/useStore"
import { useFriends } from "../../store/useFriends"

export const TopFriendsSection = () => {
    const view = useStore((s) => s.view)
    const setView = useStore((s) => s.setView)
    const tab = useFriends((s) => s.tab)
    const setTab = useFriends((s) => s.setTab)
    const pendingCount = useFriends((s) => s.pending.length)

    const goTo = (t: "all" | "pending") => {
        setTab(t)
        setView("friends")
    }

    const tabClass = (active: boolean) =>
        `h-10 rounded-lg px-3 hover:bg-gray-700 hover:text-white hover:cursor-pointer ${active ? "bg-gray-700 text-white" : ""}`

    return (
        <div className="flex flex-row p-1 items-center justify-between border-b-2 border-gray-700 shrink-0">
            <div className="w-full gap-1.5 flex flex-row justify-between items-center p-1.5">
                <div className="flex flex-row gap-2 items-center">
                    <div className="flex items-center gap-2 flex-row">
                        <UsersRound className="h-8" />
                        <p>Friends</p>
                        <div className="w-1 h-1 bg-gray-400 rounded-[50%]"></div>
                    </div>

                    <button onClick={() => goTo("all")} className={tabClass(view === "friends" && tab === "all")}>
                        All
                    </button>

                    <button onClick={() => goTo("pending")} className={tabClass(view === "friends" && tab === "pending")}>
                        Pending
                        {pendingCount > 0 && (
                            <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                                {pendingCount}
                            </span>
                        )}
                    </button>
                </div>

                <button
                    onClick={() => setView("request")}
                    className="h-10 hover:bg-indigo-600 hover:cursor-pointer hover:text-white bg-indigo-700 rounded-lg px-3"
                >
                    Add Friend
                </button>
            </div>
        </div>
    )
}