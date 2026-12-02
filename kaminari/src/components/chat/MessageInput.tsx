import { Send } from "lucide-react"
import { useState } from "react"

interface MessageInputProps {
    placeholder: string
    disabled?: boolean
    onSend: (content: string) => Promise<void>
}

const MessageInput = ({ placeholder, disabled, onSend }: MessageInputProps) => {
    const [value, setValue] = useState("")
    const [sending, setSending] = useState(false)

    const handleSend = async () => {
        const content = value.trim()
        if (!content || sending || disabled) return
        setSending(true)
        try {
            await onSend(content)
            setValue("")
        } catch (err) {
            console.error(err)
        } finally {
            setSending(false)
        }
    }

    return (
        <div className="px-4 py-3 shrink-0">
            <div className="flex flex-row items-center gap-2 bg-field border border-line rounded-xl px-4 py-3 focus-within:ring-2 focus-within:ring-brand">
                <input
                    type="text"
                    value={value}
                    disabled={disabled}
                    maxLength={2000}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    placeholder={placeholder}
                    className="bg-transparent text-fg text-sm outline-none w-full placeholder:text-fg-muted disabled:opacity-50"
                />
                <button
                    onClick={handleSend}
                    disabled={disabled || sending || !value.trim()}
                    className="text-fg-2 hover:text-brand-text transition disabled:opacity-40"
                >
                    <Send size={18} />
                </button>
            </div>
        </div>
    )
}

export default MessageInput