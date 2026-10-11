import { UsersRound } from "lucide-react"
import FriendList from './FriendsList';

export const FriendsList = () => {
    return (
    <>
        <div className="flex flex-row p-2 items-center justify-between border-b-2 border-gray-600">
            <div className="w-full gap-1.5 flex flex-row justify-between items-center p-1.5">
                <div className="flex flex-row gap-2 items-center">
                    <div className="flex items-center gap-2 flex-row">
                        <UsersRound className="h-8" />
                        <p>Friends</p>
                        <div className="w-1 h-1 bg-gray-400 rounded-[50%]"></div>
                    </div>

                    <button className="h-10 hover:bg-gray-700 rounded-lg px-3">
                        All
                    </button>

                    <button className="h-10 hover:bg-gray-700 rounded-lg px-3">
                        Pending
                    </button>
                </div>

                <button className="h-10 hover:bg-indigo-600 hover:cursor-pointer hover:text-white bg-indigo-700 rounded-lg px-3">
                    Add Friend
                </button>
            </div>
        </div>
        <div className="p-3 flex flex-col gap-4 flex-1 overflow-hidden">
            <FriendList/>
        </div>
    </>
    )
}
