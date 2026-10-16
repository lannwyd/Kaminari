import { UsersRound, Plus } from "lucide-react"
import { useStore } from "../../store/useStore"

const DmsList = () => {
    const openDM = useStore((s) => s.openDM)

    const handleClick = (i: number) => openDM({ id: String(i), username: `user_${i}` })


    return (
        <>
            <div className=" rounded-lg flex justify-start items-center gap-2 px-2 pt-4 w-full shrink-0">
                <UsersRound color="#ffffff" className="h-8" />
                <p className="text-lg">Friends</p>
            </div>
            <div className="p-px w-[60%] bg-gray-700 my-3 mx-auto shrink-0"></div>

            <div className="w-full flex flex-row items-center justify-between px-2 shrink-0">
                <p className="text-sm">Direct Messages</p>
                <Plus size={16} className="hover:text-white hover:cursor-pointer"/>
            </div>
            <div id="friends-list" className="flex-1 min-h-0 overflow-y-auto no-scrollbar w-full pt-1">
                {Array.from({ length: 20 }).map((_, i) => (
                    <div
                        key={i}
                        onClick={() => handleClick(i)}
                        className="w-full flex flex-row hover:bg-gray-700 hover:cursor-pointer rounded-lg py-1.5 px-2 items-center justify-start gap-2 mt-2"
                    >
                        <div className="bg-white rounded-[50%] w-8 h-8 shrink-0"></div>
                        <p className="truncate">User name</p>
                    </div>
                ))}
            </div>
        </>
    )
}

export default DmsList