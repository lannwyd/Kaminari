const MembersList = () => {
    const members = [
        { id: 1, username: "dali", role: "ADMIN" , online: true  },
        { id: 2, username: "ryuk", role: "MEMBER", online: true  },
        { id: 3, username: "kira", role: "MEMBER", online: false },
        { id: 4, username: "L"   , role: "MEMBER", online: false },
        { id: 5, username: "near", role: "MEMBER", online: true  },
    ]

    const online = members.filter(m => m.online)
    const offline = members.filter(m => !m.online)

    return (
        <div className="w-44 flex flex-col overflow-y-auto no-scrollbar border-l border-gray-700 p-2">
            <p className="text-xs text-gray-500 uppercase font-semibold px-2 mb-2">Online — {online.length}</p>
            {online.map((member) => (
                <div key={member.id} className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer">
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
                <div key={member.id} className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer">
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
    )
}

export default MembersList