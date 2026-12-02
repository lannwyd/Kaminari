import { UsersRound, Plus } from "lucide-react"
import { useEffect } from "react"
import { useStore } from "../../store/useStore"
import { useDms } from "../../store/useDms"

const DmsList = () => {
    const openDM = useStore((s) => s.openDM)
    const setView = useStore((s) => s.setView)
    const view = useStore((s) => s.view)
    const selectedDM = useStore((s) => s.selectedDM)
    const conversations = useDms((s) => s.conversations)
    const load = useDms((s) => s.load)

    useEffect(() => { load() }, [])

    return (
        <>
            <div className=" rounded-lg flex justify-start items-center gap-2 px-2 pt-4 w-full shrink-0">
                <UsersRound color="#ffffff" className="h-8" />
                <p className="text-lg">Friends</p>
            </div>
            <div className="p-px w-[60%] bg-gray-700 my-3 mx-auto shrink-0"></div>

            <div className="w-full flex flex-row items-center justify-between px-2 shrink-0">
                <p className="text-sm">Direct Messages</p>
                <button
                    type="button"
                    onClick={() => setView("friends")}
                    title="Find a friend"
                    className="text-gray-400 hover:text-white cursor-pointer transition"
                >
                    <Plus size={16} />
                </button>
            </div>

            <div id="friends-list" className="flex-1 min-h-0 overflow-y-auto no-scrollbar w-full pt-1">
                {conversations.length === 0 && (
                    <p className="text-xs text-gray-500 text-center mt-4 px-2">
                        No conversations yet. Click a friend to say hi.
                    </p>
                )}

                {conversations.map(({ user, lastMessage }) => {
                    const active = view === "dm" && selectedDM?.id === user.id
                    return (
                        <div
                            key={user.id}
                            onClick={() => openDM({ id: user.id, username: user.username, avatar: user.avatar })}
                            className={`w-full flex flex-row hover:bg-gray-700 hover:cursor-pointer rounded-lg py-1.5 px-2 items-center justify-start gap-2 mt-2 ${active ? "bg-gray-700" : ""}`}
                        >
                            {user.avatar
                                ? <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                                : <div className="bg-white rounded-[50%] w-8 h-8 shrink-0"></div>
                            }
                            <div className="min-w-0">
                                <p className="truncate text-sm text-white">{user.username}</p>
                                <p className="truncate text-xs text-gray-500">{lastMessage.content}</p>
                            </div>
                        </div>
                    )
                })}
            </div>
        </>
    )
}

export default DmsList