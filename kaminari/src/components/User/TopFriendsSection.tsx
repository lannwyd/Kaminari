import { UsersRound } from "lucide-react"
import { useStore } from "../../store/useStore"



export const TopFriendsSection = () => {
    const setView = useStore((s) => s.setView)

    return (
        <>
            <div className="flex flex-row p-1 items-center justify-between border-b-2 border-gray-700 shrink-0">            <div className="w-full gap-1.5 flex flex-row justify-between items-center p-1.5">
                <div className="flex flex-row gap-2 items-center">
                    <div className="flex items-center gap-2 flex-row">
                        <UsersRound className="h-8" />
                        <p>Friends</p>
                        <div className="w-1 h-1 bg-gray-400 rounded-[50%]"></div>
                    </div>

                    <button className="h-10 hover:bg-gray-700 rounded-lg px-3 hover:text-white hover:cursor-pointer">
                        All
                    </button>

                    <button className="h-10 hover:bg-gray-700 hover:cursor-pointer hover:text-white rounded-lg px-3">
                        Pending
                    </button>
                </div>

                <button onClick={() => setView("request")} className="h-10 hover:bg-indigo-600 hover:cursor-pointer hover:text-white bg-indigo-700 rounded-lg px-3">
                    Add Friend
                </button>
            </div>
            </div>
        </>
    )
}
