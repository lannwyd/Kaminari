import { Pencil, Trash2, Reply, SmilePlus, Plus, X } from "lucide-react"
import { useEffect, useState } from "react"
import { renderMarkdown } from "../../lib/markdown"
import { QUICK_REACTION_EMOJIS } from "../../lib/emojis"
import { resolveAssetUrl } from "../../lib/api"
import { useAuth } from "../../store/useAuth"
import Avatar from "../Avatar"
import EmojiPicker from "./EmojiPicker"

export interface MessageAttachment {
    id?: string
    url: string
    filename: string
    mimeType: string
    size: number
}

export interface MessageReaction {
    emoji: string
    count: number
    userIds: string[]
}

export interface ChatMessage {
    id: string
    content: string
    createdAt: string | null
    updatedAt?: string | null
    attachments?: MessageAttachment[]
    reactions?: MessageReaction[]
    replyTo?: { id: string; content: string; username: string } | null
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

const formatShortTime = (iso: string | null) => {
    if (!iso) return ""
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

const wasEdited = (m: ChatMessage) => {
    if (!m.createdAt || !m.updatedAt) return false
    return new Date(m.updatedAt).getTime() - new Date(m.createdAt).getTime() > 1000
}

interface MessageProps {
    message: ChatMessage
    grouped?: boolean
    myId?: string
    canEdit?: boolean
    canDelete?: boolean
    canReact?: boolean
    onReply?: (message: ChatMessage) => void
    onReact?: (id: string, emoji: string) => Promise<void>
    onEdit?: (id: string, content: string) => Promise<void>
    onDelete?: (id: string) => Promise<void>
}

const Message = ({
    message,
    grouped = false,
    myId,
    canEdit,
    canDelete,
    canReact,
    onReply,
    onReact,
    onEdit,
    onDelete,
}: MessageProps) => {
    const [editing, setEditing] = useState(false)
    const [value, setValue] = useState(message.content)
    const [confirming, setConfirming] = useState(false)
    const [reactOpen, setReactOpen] = useState(false)
    const [fullPickerPos, setFullPickerPos] = useState<{ top: number; left: number } | null>(null)
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const me = useAuth((s) => s.user)
    const isMe = Boolean(me && message.user.id === me.id)
    const displayAvatar = isMe && me?.avatar !== undefined ? me.avatar : message.user.avatar
    const displayName = isMe && me?.username ? me.username : message.user.username

    useEffect(() => {
        if (!lightboxUrl) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setLightboxUrl(null)
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [lightboxUrl])

    const startEdit = () => {
        setValue(message.content)
        setError("")
        setConfirming(false)
        setReactOpen(false)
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

    const handleReact = async (emoji: string) => {
        setReactOpen(false)
        setFullPickerPos(null)
        if (!onReact) return
        try {
            await onReact(message.id, emoji)
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to react")
        }
    }

    const openFullPicker = (anchorEl: HTMLElement) => {
        setReactOpen(false)
        const rect = anchorEl.getBoundingClientRect()
        const pickerWidth = 304
        const pickerHeight = 310
        const left = Math.max(12, Math.min(rect.right - pickerWidth, window.innerWidth - pickerWidth - 12))
        const fitsBelow = rect.bottom + pickerHeight + 8 <= window.innerHeight
        const top = fitsBelow ? rect.bottom + 6 : Math.max(12, rect.top - pickerHeight - 6)
        setFullPickerPos({ top, left })
    }

    const showActions = !editing && (canEdit || canDelete || Boolean(onReply) || Boolean(canReact))

    return (
        <>
            {lightboxUrl && (
                <div
                    onClick={() => setLightboxUrl(null)}
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6"
                >
                    <button
                        type="button"
                        onClick={() => setLightboxUrl(null)}
                        className="absolute top-4 right-4 p-2 rounded-full bg-raised text-fg cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                    <img
                        src={lightboxUrl}
                        alt=""
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-full max-h-full rounded-lg shadow-2xl object-contain"
                    />
                </div>
            )}

            <div className={`group relative flex flex-row rounded-lg px-2 hover:bg-hover/40 ${grouped ? "py-0.5" : "py-1.5 mt-2"}`}>
                <div className="w-14 shrink-0 pt-0.5">
                    {grouped ? (
                        <span className="hidden group-hover:inline-block text-[10px] font-mono text-fg-muted pl-1 pt-0.5 select-none">
                            {formatShortTime(message.createdAt)}
                        </span>
                    ) : (
                        <Avatar src={displayAvatar} size="h-10 w-10" />
                    )}
                </div>

                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    {message.replyTo && (
                        <div className="flex items-center gap-1.5 text-xs text-fg-muted pl-2 border-l-2 border-brand/60 mb-0.5">
                            <span className="font-semibold text-fg-2">@{message.replyTo.username}</span>
                            <span className="truncate">{message.replyTo.content || "Attachment"}</span>
                        </div>
                    )}

                    {!grouped && (
                        <div className="flex flex-row items-baseline gap-2">
                            <p className="text-sm font-semibold text-fg">{displayName}</p>
                            <p className="text-xs text-fg-muted">{formatTime(message.createdAt)}</p>
                            {wasEdited(message) && <p className="text-xs text-fg-muted">(edited)</p>}
                        </div>
                    )}

                    {editing ? (
                        <>
                            <input
                                autoFocus
                                type="text"
                                value={value}
                                maxLength={2000}
                                onChange={(e) => setValue(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") void saveEdit()
                                    if (e.key === "Escape") cancelEdit()
                                }}
                                className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                            />
                            <div className="flex flex-row items-center gap-2 mt-0.5">
                                <p className="text-xs text-fg-muted">
                                    Escape to{" "}
                                    <button
                                        type="button"
                                        onClick={cancelEdit}
                                        className="text-brand-text hover:underline cursor-pointer"
                                    >
                                        cancel
                                    </button>
                                    , Enter to{" "}
                                    <button
                                        type="button"
                                        onClick={() => void saveEdit()}
                                        disabled={busy}
                                        className="text-brand-text hover:underline cursor-pointer disabled:opacity-50"
                                    >
                                        save
                                    </button>
                                </p>
                            </div>
                        </>
                    ) : (
                        message.content && (
                            <div className="text-sm text-fg-2 leading-relaxed wrap-break-word">
                                {renderMarkdown(message.content)}
                            </div>
                        )
                    )}

                    {message.attachments && message.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                            {message.attachments.map((att, idx) => {
                                const url = resolveAssetUrl(att.url)
                                if (!url) return null
                                return (
                                    <img
                                        key={att.id ?? `${url}-${idx}`}
                                        src={url}
                                        alt={att.filename}
                                        onClick={() => setLightboxUrl(url)}
                                        className="max-h-64 max-w-xs rounded-lg border border-line object-cover cursor-pointer hover:opacity-95 transition"
                                    />
                                )
                            })}
                        </div>
                    )}

                    {message.reactions && message.reactions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                            {message.reactions.map((r) => {
                                const active = Boolean(myId && r.userIds.includes(myId))
                                return (
                                    <button
                                        key={r.emoji}
                                        type="button"
                                        onClick={() => void handleReact(r.emoji)}
                                        className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition cursor-pointer ${
                                            active
                                                ? "bg-brand-soft border-brand text-fg"
                                                : "bg-field border-line text-fg-2 hover:bg-hover"
                                        }`}
                                    >
                                        <span>{r.emoji}</span>
                                        <span className="text-[11px]">{r.count}</span>
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    {error && <p className="text-danger text-xs">{error}</p>}
                </div>

                {confirming && (
                    <div className="absolute right-2 -top-3 flex flex-row items-center gap-1 bg-raised border border-line rounded-lg px-2 py-1 shadow-lg z-20">
                        <p className="text-xs text-fg-2 mr-1">Delete?</p>
                        <button
                            onClick={() => void confirmDelete()}
                            disabled={busy}
                            className="text-xs px-2 py-0.5 rounded bg-danger hover:opacity-90 text-white disabled:opacity-50 cursor-pointer"
                        >
                            Yes
                        </button>
                        <button
                            onClick={() => setConfirming(false)}
                            className="text-xs px-2 py-0.5 rounded bg-hover hover:bg-line text-fg cursor-pointer"
                        >
                            No
                        </button>
                    </div>
                )}

                {reactOpen && (
                    <div className="absolute right-2 -top-10 flex flex-row items-center gap-1 bg-raised border border-line rounded-lg px-2 py-1 shadow-xl z-20">
                        {QUICK_REACTION_EMOJIS.map((emoji) => (
                            <button
                                key={emoji}
                                type="button"
                                onClick={() => void handleReact(emoji)}
                                className="p-1 rounded hover:bg-hover text-sm cursor-pointer"
                            >
                                {emoji}
                            </button>
                        ))}
                        <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => openFullPicker(e.currentTarget)}
                            title="More emojis"
                            className="p-1 rounded hover:bg-hover text-fg-2 hover:text-fg cursor-pointer border-l border-line pl-1.5 ml-0.5"
                        >
                            <Plus size={14} />
                        </button>
                    </div>
                )}

                {fullPickerPos && (
                    <div
                        className="fixed z-50"
                        style={{ top: fullPickerPos.top, left: fullPickerPos.left }}
                    >
                        <EmojiPicker
                            onSelect={(emoji) => void handleReact(emoji)}
                            onClose={() => setFullPickerPos(null)}
                        />
                    </div>
                )}

                {showActions && !confirming && (
                    <div className="absolute right-2 -top-3 hidden group-hover:flex flex-row bg-raised border border-line rounded-lg shadow-lg z-10 overflow-hidden">
                        {canReact && (
                            <button
                                onClick={() => setReactOpen((v) => !v)}
                                title="React"
                                className="p-1.5 text-fg-2 hover:text-fg hover:bg-hover cursor-pointer"
                            >
                                <SmilePlus size={14} />
                            </button>
                        )}
                        {onReply && (
                            <button
                                onClick={() => onReply(message)}
                                title="Reply"
                                className="p-1.5 text-fg-2 hover:text-fg hover:bg-hover cursor-pointer"
                            >
                                <Reply size={14} />
                            </button>
                        )}
                        {canEdit && (
                            <button
                                onClick={startEdit}
                                title="Edit"
                                className="p-1.5 text-fg-2 hover:text-fg hover:bg-hover cursor-pointer"
                            >
                                <Pencil size={14} />
                            </button>
                        )}
                        {canDelete && (
                            <button
                                onClick={() => setConfirming(true)}
                                title="Delete"
                                className="p-1.5 text-fg-2 hover:text-danger hover:bg-hover cursor-pointer"
                            >
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </>
    )
}

export default Message
