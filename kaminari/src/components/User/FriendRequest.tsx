import { TopFriendsSection } from './TopFriendsSection';

export const FriendRequest = () => {
    return (
        <>
            <TopFriendsSection />
            <div className="flex flex-col p-4 gap-4">
                <div className="flex flex-col gap-2">
                    <p className="text-2xl">Add a friend</p>
                    <p className="text-gray-400">use their username to send a friend request</p>
                </div>
                <div className="flex bg-gray-800 border border-gray-500 p-2 rounded-lg justify-between">
                    <input
                        type="text"
                        placeholder="send by username ..."
                        className="flex-1 outline-none bg-transparent text-white placeholder-gray-500"
                    />
                    <button className=" hover:bg-indigo-600 hover:cursor-pointer hover:text-white bg-indigo-700 rounded-lg py-1 px-3">
                        send friend request
                    </button>
                </div>
            </div>

        </>
    )
}
