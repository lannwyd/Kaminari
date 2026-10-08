import { UserRoundPlus, ChevronRight, Plus, ScrollText, Volume2 } from "lucide-react";

const textChannels = Array.from({ length: 10 }, () => "general")
const voiceChannels = Array.from({ length: 10 }, () => "General Voice")
const ChannelList = () => {
  return (
    <>
          <div className="w-full flex flex-row justify-between items-center">
              <div className="hover:bg-gray-700 rounded-lg flex justify-start items-center gap-1.5 p-1.5 w-[75%]">
                  <p className="text-sm font-bold truncate w-3/4">long ahh server name</p>
                  <ChevronRight color="#ffffff" className="h-8" />
              </div>
              <div className="p-2.5 flex justify-center items-center hover:bg-gray-700 rounded-xl">
                  <UserRoundPlus color="#ffffff" />
              </div>
          </div>
          <div className="p-px w-[60%] bg-gray-700 my-2 self-center"></div>
          <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
              <div>
                  <div className="w-full flex flex-row justify-between p-2">
                      <p className="text-sm">Text channels</p>
                      <Plus size={18} />
                  </div>
                  {textChannels.map((channel, index) => (
                      <div key={index} className="flex flex-row gap-2.5 items-center rounded-lg p-1 hover:bg-gray-700 cursor-pointer">
                          <ScrollText size={20} color="#ffffff" />
                          <p className="text-white text-sm truncate w-3/4">{channel}</p>
                      </div>
                  ))}
              </div>
              <div className="mt-4">
                  <div className="w-full flex flex-row justify-between p-2">
                      <p className="text-sm">Voice channels</p>
                      <Plus size={18} />
                  </div>
                  {voiceChannels.map((channel, index) => (
                      <div key={index} className="flex flex-row gap-2.5 items-center rounded-lg p-1 hover:bg-gray-700 cursor-pointer">
                          <Volume2 size={20} color="#ffffff" />
                          <p className="text-white text-sm truncate w-3/4">{channel}</p>
                      </div>
                  ))}
              </div>
          </div>
    </>
  )
}

export default ChannelList