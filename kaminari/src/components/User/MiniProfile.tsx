import { Settings } from "lucide-react";

const MiniProfile = () => {
    return (
        <div className="mt-auto shrink-0 flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer">
            <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-gray-600" />
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-gray-800" />
            </div>
            <div className="flex-1 overflow-hidden">
                <p className="text-xs font-semibold text-white truncate">dali</p>
                <p className="text-xs text-gray-500 truncate">Online</p>
            </div>
            <Settings size={14} className="text-gray-500 shrink-0" />
        </div>
    )
}

export default MiniProfile