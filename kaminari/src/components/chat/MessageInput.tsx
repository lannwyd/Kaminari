import { Send, ImagePlus, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useToast } from "../../store/useToast"
import { api, resolveAssetUrl } from "../../lib/api"
import type { MessageAttachment } from "./Message"

interface MessageInputProps {
    placeholder: string
    disabled?: boolean
    replyTo?: { id: string; username: string; content: string } | null
    onCancelReply?: () => void
    onSend: (content: string, attachments: MessageAttachment[]) => Promise<void>
    onTyping?: (active: boolean) => void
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
    const [pendingFiles, setPendingFiles] = useState<MessageAttachment[]>([])
    const [uploading, setUploading] = useState(false)
    const [sending, setSending] = useState(false)

    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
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

    const resize = (el: HTMLTextAreaElement) => {
        el.style.height = "auto"
        el.style.height = `${Math.min(el.scrollHeight, 140)}px`
    }

    const uploadFiles = async (files: FileList | File[]) => {
        const list = Array.from(files).filter((f) => f.type.startsWith("image/"))
        if (list.length === 0) return

        const remaining = 4 - pendingFiles.length
        if (remaining <= 0) {
            useToast.getState().error("Maximum 4 images per message")
            return
        }

        setUploading(true)
        try {
            const uploaded: MessageAttachment[] = []
            for (const file of list.slice(0, remaining)) {
                const form = new FormData()
                form.append("file", file)
                const res = await api.post("/uploads?kind=attachment", form, {
                    headers: { "Content-Type": "multipart/form-data" },
                })
                uploaded.push(res.data)
            }
            setPendingFiles((prev) => [...prev, ...uploaded])
        } catch (err: any) {
            useToast.getState().error(err.response?.data?.message ?? "Failed to upload image")
        } finally {
            setUploading(false)
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const next = e.target.value
        setValue(next)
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
                void uploadFiles(images)
            }
        }
    }

    const handleSend = async () => {
        const content = value.trim()
        if ((!content && pendingFiles.length === 0) || sending || uploading || disabled) return
        setSending(true)
        stopTyping()
        try {
            await onSend(content, pendingFiles)
            setValue("")
            setPendingFiles([])
            if (textareaRef.current) textareaRef.current.style.height = "auto"
        } catch (err: any) {
            console.error(err)
            useToast.getState().error(err.response?.data?.message ?? "Failed to send message")
        } finally {
            setSending(false)
        }
    }

    return (
        <div
            className="px-4 py-3 shrink-0"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault()
                if (!disabled && e.dataTransfer.files.length > 0) {
                    void uploadFiles(e.dataTransfer.files)
                }
            }}
        >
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

            {pendingFiles.length > 0 && (
                <div className={`flex flex-wrap gap-2 bg-field border border-b-0 border-line px-3 pt-2.5 pb-1 ${replyTo ? "" : "rounded-t-xl"}`}>
                    {pendingFiles.map((att, idx) => (
                        <div key={`${att.url}-${idx}`} className="relative group">
                            <img
                                src={resolveAssetUrl(att.url)}
                                alt={att.filename}
                                className="h-16 w-16 rounded-lg object-cover border border-line"
                            />
                            <button
                                type="button"
                                onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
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
                    if (e.target.files) void uploadFiles(e.target.files)
                    e.target.value = ""
                }}
            />

            <div className={`flex flex-row items-end gap-2 bg-field border border-line px-3 py-2.5 focus-within:ring-2 focus-within:ring-brand ${
                replyTo || pendingFiles.length > 0 ? "rounded-b-xl" : "rounded-xl"
            }`}>
                <button
                    type="button"
                    disabled={disabled || uploading}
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
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault()
                            void handleSend()
                        }
                    }}
                    placeholder={uploading ? "Uploading image..." : placeholder}
                    className="bg-transparent text-fg text-sm outline-none w-full resize-none leading-5 py-0.5 placeholder:text-fg-muted disabled:opacity-50 no-scrollbar"
                />

                <button
                    type="button"
                    onClick={() => void handleSend()}
                    disabled={disabled || sending || uploading || (!value.trim() && pendingFiles.length === 0)}
                    className="text-fg-2 hover:text-brand-text transition disabled:opacity-40 pb-0.5 cursor-pointer"
                >
                    <Send size={18} />
                </button>
            </div>
        </div>
    )
}

export default MessageInput
