import { Send, ImagePlus, Pencil, X, Smile } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useToast } from "../../store/useToast"
import { api } from "../../lib/api"
import { searchEmojis, recordRecentEmoji } from "../../lib/emojis"
import type { MessageAttachment } from "./Message"
import ImageAdjustModal from "../ImageAdjustModal"
import EmojiPicker from "./EmojiPicker"

interface MessageInputProps {
    placeholder: string
    disabled?: boolean
    replyTo?: { id: string; username: string; content: string } | null
    onCancelReply?: () => void
    onSend: (content: string, attachments: MessageAttachment[]) => Promise<void>
    onTyping?: (active: boolean) => void
}

interface StagedImage {
    id: string
    file: File
    previewUrl: string
}

const MessageInput = ({
    placeholder,
    disabled,
    replyTo,
    onCancelReply,
    onSend,
    onTyping,
}: MessageInputProps) => {
    const [value, setValue] = useState("")
    const [staged, setStaged] = useState<StagedImage[]>([])
    const [editingId, setEditingId] = useState<string | null>(null)
    const [sending, setSending] = useState(false)
    const [emojiOpen, setEmojiOpen] = useState(false)
    const [cursorPos, setCursorPos] = useState(0)

    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const stagedRef = useRef<StagedImage[]>([])
    stagedRef.current = staged

    const typingActiveRef = useRef(false)
    const lastEmitRef = useRef(0)
    const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const stopTyping = () => {
        if (stopTimerRef.current) {
            clearTimeout(stopTimerRef.current)
            stopTimerRef.current = null
        }
        if (typingActiveRef.current) {
            typingActiveRef.current = false
            onTyping?.(false)
        }
    }

    useEffect(() => {
        return () => stopTyping()
    }, [onTyping])

    useEffect(() => {
        return () => {
            for (const item of stagedRef.current) URL.revokeObjectURL(item.previewUrl)
        }
    }, [])

    const resize = (el: HTMLTextAreaElement) => {
        el.style.height = "auto"
        el.style.height = `${Math.min(el.scrollHeight, 140)}px`
    }

    const stageFiles = (files: FileList | File[]) => {
        const list = Array.from(files).filter((f) => f.type.startsWith("image/"))
        if (list.length === 0) return

        const remaining = 4 - staged.length
        if (remaining <= 0) {
            useToast.getState().error("Maximum 4 images per message")
            return
        }

        const nextItems: StagedImage[] = list.slice(0, remaining).map((file) => ({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
            previewUrl: URL.createObjectURL(file),
        }))
        setStaged((prev) => [...prev, ...nextItems])
    }

    const removeStaged = (id: string) => {
        setStaged((prev) => {
            const target = prev.find((x) => x.id === id)
            if (target) URL.revokeObjectURL(target.previewUrl)
            return prev.filter((x) => x.id !== id)
        })
    }

    const replaceStagedFile = (id: string, file: File) => {
        const nextUrl = URL.createObjectURL(file)
        setStaged((prev) =>
            prev.map((item) => {
                if (item.id !== id) return item
                URL.revokeObjectURL(item.previewUrl)
                return { ...item, file, previewUrl: nextUrl }
            })
        )
    }

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const next = e.target.value
        setValue(next)
        setCursorPos(e.target.selectionStart ?? next.length)
        resize(e.target)

        if (!onTyping) return
        if (!next.trim()) {
            stopTyping()
            return
        }

        const now = Date.now()
        if (!typingActiveRef.current || now - lastEmitRef.current > 2000) {
            typingActiveRef.current = true
            lastEmitRef.current = now
            onTyping(true)
        }
        if (stopTimerRef.current) clearTimeout(stopTimerRef.current)
        stopTimerRef.current = setTimeout(stopTyping, 2500)
    }

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const items = e.clipboardData?.files
        if (items && items.length > 0) {
            const images = Array.from(items).filter((f) => f.type.startsWith("image/"))
            if (images.length > 0) {
                e.preventDefault()
                stageFiles(images)
            }
        }
    }

    const shortcodeMatch = useMemo(() => {
        if (disabled) return null
        const slice = value.slice(0, cursorPos)
        const m = slice.match(/(?:^|\s):([a-zA-Z0-9_+-]{2,})$/)
        if (!m || !m[1]) return null
        const matches = searchEmojis(m[1], 6)
        if (matches.length === 0) return null
        return {
            start: slice.length - m[1].length - 1,
            end: slice.length,
            matches,
        }
    }, [value, cursorPos, disabled])

    const insertEmojiAt = (emoji: string, replaceStart?: number, replaceEnd?: number) => {
        const el = textareaRef.current
        const start = replaceStart ?? el?.selectionStart ?? value.length
        const end = replaceEnd ?? el?.selectionEnd ?? start
        const next = value.slice(0, start) + emoji + value.slice(end)
        const caret = start + emoji.length
        setValue(next)
        setCursorPos(caret)
        recordRecentEmoji(emoji)
        requestAnimationFrame(() => {
            if (!textareaRef.current) return
            textareaRef.current.focus()
            textareaRef.current.setSelectionRange(caret, caret)
            resize(textareaRef.current)
        })
    }

    const handleSend = async () => {
        const content = value.trim()
        if ((!content && staged.length === 0) || sending || disabled) return
        setEmojiOpen(false)
        setSending(true)
        stopTyping()
        try {
            const uploaded: MessageAttachment[] = []
            for (const item of staged) {
                const form = new FormData()
                form.append("file", item.file)
                const res = await api.post("/uploads?kind=attachment", form, {
                    headers: { "Content-Type": "multipart/form-data" },
                })
                uploaded.push(res.data)
            }
            await onSend(content, uploaded)
            for (const item of staged) URL.revokeObjectURL(item.previewUrl)
            setValue("")
            setStaged([])
            if (textareaRef.current) textareaRef.current.style.height = "auto"
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to send message")
        } finally {
            setSending(false)
        }
    }

    const editingTarget = editingId ? staged.find((x) => x.id === editingId) ?? null : null

    return (
        <>
            {editingTarget && (
                <ImageAdjustModal
                    file={editingTarget.file}
                    shape="free"
                    title="Adjust Attachment"
                    confirmLabel="Save Image"
                    onCancel={() => setEditingId(null)}
                    onConfirm={(edited) => {
                        replaceStagedFile(editingTarget.id, edited)
                        setEditingId(null)
                    }}
                />
            )}

            <div
                className="relative px-4 py-3 shrink-0"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault()
                    if (!disabled && e.dataTransfer.files.length > 0) {
                        stageFiles(e.dataTransfer.files)
                    }
                }}
            >
                {emojiOpen && (
                    <div className="absolute bottom-full right-4 mb-2 z-40">
                        <EmojiPicker
                            onSelect={(emoji) => insertEmojiAt(emoji)}
                            onClose={() => setEmojiOpen(false)}
                        />
                    </div>
                )}

                {shortcodeMatch && !emojiOpen && (
                    <div className="flex flex-wrap items-center gap-1.5 bg-raised border border-line rounded-xl px-2.5 py-1.5 mb-2 shadow-lg">
                        {shortcodeMatch.matches.map((entry, idx) => (
                            <button
                                key={entry.emoji}
                                type="button"
                                onMouseDown={(e) => {
                                    e.preventDefault()
                                    insertEmojiAt(entry.emoji, shortcodeMatch.start, shortcodeMatch.end)
                                }}
                                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs cursor-pointer transition ${
                                    idx === 0
                                        ? "bg-brand-soft text-fg"
                                        : "hover:bg-hover text-fg-2"
                                }`}
                            >
                                <span className="text-sm leading-none">{entry.emoji}</span>
                                <span className="font-mono text-[11px]">:{entry.shortcodes[0]}:</span>
                            </button>
                        ))}
                        <span className="text-[10px] text-fg-muted ml-auto pr-1">Tab to insert</span>
                    </div>
                )}
                {replyTo && (
                    <div className="flex items-center justify-between bg-raised border border-b-0 border-line rounded-t-xl px-3.5 py-1.5 text-xs">
                        <p className="text-fg-2 truncate">
                            Replying to <span className="font-semibold text-fg">@{replyTo.username}</span>:{" "}
                            <span className="text-fg-muted">{replyTo.content || "Attachment"}</span>
                        </p>
                        <button
                            type="button"
                            onClick={onCancelReply}
                            className="text-fg-muted hover:text-fg ml-2 cursor-pointer"
                        >
                            <X size={14} />
                        </button>
                    </div>
                )}

                {staged.length > 0 && (
                    <div className={`flex flex-wrap gap-2.5 bg-field border border-b-0 border-line px-3 pt-2.5 pb-1.5 ${replyTo ? "" : "rounded-t-xl"}`}>
                        {staged.map((item) => (
                            <div key={item.id} className="relative group">
                                <img
                                    src={item.previewUrl}
                                    alt={item.file.name}
                                    onClick={() => setEditingId(item.id)}
                                    title="Click to crop, rotate, or replace"
                                    className="h-16 w-16 rounded-lg object-cover border border-line cursor-pointer hover:opacity-90 transition"
                                />
                                <button
                                    type="button"
                                    onClick={() => setEditingId(item.id)}
                                    title="Adjust or change image"
                                    className="absolute bottom-1 right-1 bg-raised/90 border border-line rounded-md p-1 text-fg-2 hover:text-fg opacity-0 group-hover:opacity-100 transition cursor-pointer"
                                >
                                    <Pencil size={10} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => removeStaged(item.id)}
                                    title="Remove image"
                                    className="absolute -top-1.5 -right-1.5 bg-raised border border-line rounded-full p-0.5 text-fg hover:text-danger cursor-pointer"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                        if (e.target.files) stageFiles(e.target.files)
                        e.target.value = ""
                    }}
                />

                <div className={`flex flex-row items-end gap-2 bg-field border border-line px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand ${
                    replyTo || staged.length > 0 ? "rounded-b-xl" : "rounded-xl"
                }`}>
                    <button
                        type="button"
                        disabled={disabled || sending}
                        onClick={() => fileRef.current?.click()}
                        title="Attach image"
                        className="text-fg-2 hover:text-fg transition disabled:opacity-40 pb-0.5 cursor-pointer"
                    >
                        <ImagePlus size={18} />
                    </button>

                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={value}
                        disabled={disabled}
                        maxLength={2000}
                        onChange={handleChange}
                        onPaste={handlePaste}
                        onClick={(e) => setCursorPos(e.currentTarget.selectionStart ?? value.length)}
                        onKeyUp={(e) => setCursorPos(e.currentTarget.selectionStart ?? value.length)}
                        onKeyDown={(e) => {
                            if (e.key === "Tab" && shortcodeMatch && shortcodeMatch.matches[0]) {
                                e.preventDefault()
                                insertEmojiAt(
                                    shortcodeMatch.matches[0].emoji,
                                    shortcodeMatch.start,
                                    shortcodeMatch.end
                                )
                                return
                            }
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault()
                                void handleSend()
                            }
                        }}
                        placeholder={sending && staged.length > 0 ? "Uploading image..." : placeholder}
                        className="bg-transparent text-fg text-sm outline-none w-full resize-none leading-5 py-0.5 placeholder:text-fg-muted disabled:opacity-50 no-scrollbar"
                    />

                    <button
                        type="button"
                        disabled={disabled || sending}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => setEmojiOpen((v) => !v)}
                        title="Insert emoji"
                        className={`transition disabled:opacity-40 pb-0.5 cursor-pointer ${
                            emojiOpen ? "text-brand-text" : "text-fg-2 hover:text-fg"
                        }`}
                    >
                        <Smile size={18} />
                    </button>

                    <button
                        type="button"
                        onClick={() => void handleSend()}
                        disabled={disabled || sending || (!value.trim() && staged.length === 0)}
                        className="text-fg-2 hover:text-brand-text transition disabled:opacity-40 pb-0.5 cursor-pointer"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </>
    )
}

export default MessageInput
