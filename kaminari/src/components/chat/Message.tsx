export interface ChatMessage {
    id: string
    content: string
    createdAt: string | null
    user: {
        id: string
        username: string
        avatar?: string | null
    }
}

const formatTime = (iso: string | null) => {
    if (!iso) return ""
    const d = new Date(iso)
    const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    const isToday = d.toDateString() === new Date().toDateString()
    return isToday ? `today at ${time}` : `${d.toLocaleDateString()} ${time}`
}

const Message = ({ message }: { message: ChatMessage }) => {
    return (
        <div className="flex flex-row">
            <div className="w-16 shrink-0">
                {message.user.avatar
                    ? <img src={message.user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                    : <div className="h-10 w-10 rounded-full bg-gray-600"></div>
                }
            </div>
            <div className="flex flex-col gap-0.5 py-0.5 min-w-0">
                <div className="flex flex-row items-baseline gap-2">
                    <p className="text-sm font-semibold">{message.user.username}</p>
                    <p className="text-xs text-gray-500">{formatTime(message.createdAt)}</p>
                </div>
                <p className="text-sm text-gray-300 leading-relaxed wrap-break-word">{message.content}</p>
            </div>
        </div>
    )
}

export default Message