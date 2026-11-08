import { Pencil, Trash2 } from "lucide-react"
import { useState } from "react"

export interface ChatMessage {
    id: string
    content: string
    createdAt: string | null
    updatedAt?: string | null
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

const wasEdited = (m: ChatMessage) => {
    if (!m.createdAt || !m.updatedAt) return false
    return new Date(m.updatedAt).getTime() - new Date(m.createdAt).getTime() > 1000
}

interface MessageProps {
    message: ChatMessage
    canEdit?: boolean
    canDelete?: boolean
    onEdit?: (id: string, content: string) => Promise<void>
    onDelete?: (id: string) => Promise<void>
}

const Message = ({ message, canEdit, canDelete, onEdit, onDelete }: MessageProps) => {
    const [editing, setEditing] = useState(false)
    const [value, setValue] = useState(message.content)
    const [confirming, setConfirming] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    const startEdit = () => {
        setValue(message.content)
        setError("")
        setConfirming(false)
        setEditing(true)
    }

    const cancelEdit = () => {
        setValue(message.content)
        setError("")
        setEditing(false)
    }

    const saveEdit = async () => {
        const content = value.trim()
        if (!content || busy || !onEdit) return
        if (content === message.content) {
            setEditing(false)
            return
        }
        setBusy(true)
        setError("")
        try {
            await onEdit(message.id, content)
            setEditing(false)
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to edit message")
        } finally {
            setBusy(false)
        }
    }

    const confirmDelete = async () => {
        if (busy || !onDelete) return
        setBusy(true)
        setError("")
        try {
            await onDelete(message.id)
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to delete message")
            setConfirming(false)
            setBusy(false)
        }
    }

    const showActions = !editing && (canEdit || canDelete)

    return (
        <div className="group relative flex flex-row rounded-lg hover:bg-gray-900/30">
            <div className="w-16 shrink-0">
                {message.user.avatar
                    ? <img src={message.user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                    : <div className="h-10 w-10 rounded-full bg-gray-600"></div>
                }
            </div>

            <div className="flex flex-col gap-0.5 py-0.5 min-w-0 flex-1">
                <div className="flex flex-row items-baseline gap-2">
                    <p className="text-sm font-semibold">{message.user.username}</p>
                    <p className="text-xs text-gray-500">{formatTime(message.createdAt)}</p>
                    {wasEdited(message) && <p className="text-xs text-gray-600">(edited)</p>}
                </div>

                {editing ? (
                    <>
                        <input
                            autoFocus
                            type="text"
                            value={value}
                            maxLength={2000}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") saveEdit()
                                if (e.key === "Escape") cancelEdit()
                            }}
                            className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                        <div className="flex flex-row items-center gap-2 mt-0.5">
                            <p className="text-xs text-gray-500">
                                Escape to{" "}
                                <button
                                    type="button"
                                    onClick={cancelEdit}
                                    className="text-indigo-400 hover:text-indigo-500 cursor-pointer"
                                >
                                    cancel
                                </button>
                                , Enter to{" "}
                                <button
                                    type="button"
                                    onClick={saveEdit}
                                    disabled={busy}
                                    className="text-indigo-400 hover:text-indigo-500 cursor-pointer disabled:opacity-50"
                                >
                                    save
                                </button>
                            </p>
                        </div>
                    </>
                ) : (
                    <p className="text-sm text-gray-300 leading-relaxed wrap-break-word">{message.content}</p>
                )}

                {error && <p className="text-red-400 text-xs">{error}</p>}
            </div>

            {confirming && (
                <div className="absolute right-2 -top-3 flex flex-row items-center gap-1 bg-gray-900 border border-gray-700 rounded-lg px-2 py-1 shadow-lg">
                    <p className="text-xs text-gray-300 mr-1">Delete?</p>
                    <button
                        onClick={confirmDelete}
                        disabled={busy}
                        className="text-xs px-2 py-0.5 rounded bg-red-500 hover:bg-red-600 text-white disabled:opacity-50"
                    >
                        Yes
                    </button>
                    <button
                        onClick={() => setConfirming(false)}
                        className="text-xs px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600 text-white"
                    >
                        No
                    </button>
                </div>
            )}

            {showActions && !confirming && (
                <div className="absolute right-2 -top-3 hidden group-hover:flex flex-row bg-gray-900 border border-gray-700 rounded-lg shadow-lg">
                    {canEdit && (
                        <button
                            onClick={startEdit}
                            title="Edit"
                            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-l-lg"
                        >
                            <Pencil size={14} />
                        </button>
                    )}
                    {canDelete && (
                        <button
                            onClick={() => setConfirming(true)}
                            title="Delete"
                            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-r-lg"
                        >
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}

export default Message