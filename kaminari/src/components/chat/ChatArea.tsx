import { UsersRound, Plus } from "lucide-react"

const ChatArea = () => {
  return (
      <div className="w-44 p-2 flex flex-col items-center overflow-scroll no-scrollbar">
          <div className="hover:bg-gray-700 rounded-lg flex justify-start items-center gap-1.5 px-2 py-1.5  w-full">
              <UsersRound color="#ffffff" className="h-8" />
              <p className="  text-lg ">Friends</p>
          </div>
          <div className="h-px w-[50%] bg-gray-500 my-2"></div>
          <div className="w-full flex flex-row items-center justify-between px-2">
              <p className="text-sm">Direct Messages</p>
              <Plus size={16} />
          </div>
          <div id="friends-list" className="w-full pt-1  ">
              {Array.from({ length: 20 }).map((_, index) => (
                  <div className="w-full flex flex-row hover:bg-gray-700  rounded-lg py-1.5 px-2 items-center justify-start gap-2 mt-2 ">
                      <div className="bg-white rounded-[50%] w-8 h-8"></div>
                      <p className="">User name</p>
                  </div>
              ))}

          </div>
      </div>
  )
}

export default ChatArea