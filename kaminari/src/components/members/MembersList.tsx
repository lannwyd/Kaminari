import { Copy, UserRoundPlus, X } from "lucide-react";
import { useState } from "react";

interface Member {
    id: number
    username: string
    role: string
    online: boolean
}

const MemberProfile = ({ member, onClose }: { member: Member, onClose: () => void }) => {
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">Profile</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col items-center gap-2">
                    <div className="relative">
                        <div className="w-20 h-20 rounded-full bg-gray-600" />
                        <div className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-gray-900 ${member.online ? "bg-green-500" : "bg-gray-500"}`} />
                    </div>
                    <p className="text-white font-semibold text-lg">{member.username}</p>
                    <p className="text-xs text-gray-500 uppercase">{member.role}</p>
                    <p className={`text-xs ${member.online ? "text-green-400" : "text-gray-500"}`}>
                        {member.online ? "Online" : "Offline"}
                    </p>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-gray-700">
                    <button
                        onClick={() => navigator.clipboard.writeText(`${member.username}#${member.id}`)}
                        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 text-gray-300 text-sm w-full"
                    >
                        <Copy size={14} /> Copy User ID
                    </button>
                    <button className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-indigo-600/20 text-indigo-400 text-sm w-full">
                        <UserRoundPlus size={14} /> Send Friend Request
                    </button>
                </div>
            </div>
        </div>
    )
}

const MembersList = () => {
    const [selected, setSelected] = useState<Member | null>(null)

    const members = [
        { id: 1, username: "dali", role: "ADMIN", online: true },
        { id: 2, username: "ryuk", role: "MEMBER", online: true },
        { id: 3, username: "kira", role: "MEMBER", online: false },
        { id: 4, username: "L", role: "MEMBER", online: false },
        { id: 5, username: "near", role: "MEMBER", online: true },
    ]

    const online = members.filter(m => m.online)
    const offline = members.filter(m => !m.online)

    return (
        <>
            {selected && <MemberProfile member={selected} onClose={() => setSelected(null)} />}
            <div className="w-44 flex flex-col overflow-y-auto no-scrollbar border-l border-gray-700 p-2">
                <p className="text-xs text-gray-500 uppercase font-semibold px-2 mb-2">Online — {online.length}</p>
                {online.map((member) => (
                    <div
                        key={member.id}
                        onClick={() => setSelected(member)}
                        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer"
                    >
                        <div className="relative shrink-0">
                            <div className="w-8 h-8 rounded-full bg-gray-600" />
                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-gray-800" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-white truncate">{member.username}</p>
                            <p className="text-xs text-gray-500">{member.role}</p>
                        </div>
                    </div>
                ))}

                <p className="text-xs text-gray-500 uppercase font-semibold px-2 mt-4 mb-2">Offline — {offline.length}</p>
                {offline.map((member) => (
                    <div
                        key={member.id}
                        onClick={() => setSelected(member)}
                        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer"
                    >
                        <div className="relative shrink-0">
                            <div className="w-8 h-8 rounded-full bg-gray-600 opacity-50" />
                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-gray-500 border-2 border-gray-800" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-gray-500 truncate">{member.username}</p>
                            <p className="text-xs text-gray-600">{member.role}</p>
                        </div>
                    </div>
                ))}
            </div>
        </>
    )
}

export default MembersList