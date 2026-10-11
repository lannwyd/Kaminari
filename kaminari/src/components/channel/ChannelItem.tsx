import { ScrollText, Volume2, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useStore } from "../../store/useStore";

interface ChannelItemProps {
    id: string
    name: string
    type: "text" | "voice"
    users?: string[]
}

const ChannelItem = ({ id, name, type, users = [] }: ChannelItemProps) => {
    const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
    const { setSelectedChannel, joinVoiceChannel } = useStore()

    const handleRightClick = (e: React.MouseEvent) => {
        e.preventDefault()
        setMenu({ x: e.clientX, y: e.clientY })
    }

    const handleClick = () => {
        if (type === "text") {
            setSelectedChannel({ id, name, type })
        } else {
            joinVoiceChannel({ id, name, type })
        }
    }

    const closeMenu = () => setMenu(null)

    return (
        <>
            {menu && (
                <>
                    <div className="fixed inset-0 z-40" onClick={closeMenu} />
                    <div
                        className="fixed z-50 bg-gray-900 border border-gray-700 rounded-lg p-1 shadow-xl flex flex-col gap-0.5 w-48"
                        style={{ top: menu.y, left: menu.x }}
                    >
                        <button className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-700 text-gray-300 text-xs w-full">
                            <Pencil size={13} /> Edit Channel
                        </button>
                        <button className="flex flex-row items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-500/20 text-red-400 text-xs w-full">
                            <Trash2 size={13} /> Delete Channel
                        </button>
                    </div>
                </>
            )}

            <div onContextMenu={handleRightClick} onClick={handleClick}>
                <div className="flex flex-row gap-2.5 items-center rounded-lg p-1 hover:bg-gray-700 cursor-pointer">
                    {type === "text"
                        ? <ScrollText size={20} color="#ffffff" />
                        : <Volume2 size={20} color="#ffffff" />
                    }
                    <p className="text-white text-sm truncate w-3/4">{name}</p>
                </div>
                {users.map((user, i) => (
                    <div key={i} className="flex flex-row gap-2 items-center pl-6 py-0.5 rounded-lg hover:bg-gray-700 cursor-pointer">
                        <div className="relative shrink-0">
                            <div className="w-5 h-5 rounded-full bg-gray-600" />
                            <div className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-green-500 border border-gray-800" />
                        </div>
                        <p className="text-xs text-gray-400 truncate">{user}</p>
                    </div>
                ))}
            </div>
        </>
    )
}

export default ChannelItem