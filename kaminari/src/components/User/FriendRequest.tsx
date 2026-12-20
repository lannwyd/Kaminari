import { useState } from "react"
import { TopFriendsSection } from "./TopFriendsSection"
import { api } from "../../lib/api"

export const FriendRequest = () => {
    const [username, setUsername] = useState("")
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null)

    const handleSend = async () => {
        const name = username.trim()
        if (!name || loading) return
        setLoading(true)
        setMessage(null)
        try {
            await api.post("/friends", { username: name })
            setMessage({ type: "ok", text: `Friend request sent to ${name}` })
            setUsername("")
        } catch (err: any) {
            setMessage({ type: "error", text: err.response?.data?.message ?? "Failed to send request" })
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <TopFriendsSection />
            <div className="flex flex-col p-6 gap-4 max-w-lg">
                <div className="flex flex-col gap-1">
                    <p className="text-base font-semibold tracking-tight text-fg">Add a friend</p>
                    <p className="text-xs text-fg-2">Send a request using their exact Kaminari username.</p>
                </div>
                <div className="flex items-center gap-2 bg-field border border-line p-1.5 rounded-lg focus-within:ring-2 focus-within:ring-brand">
                    <input
                        autoFocus
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSend()}
                        placeholder="Enter username..."
                        className="flex-1 px-2 text-sm outline-none bg-transparent text-fg placeholder:text-fg-muted"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!username.trim() || loading}
                        className="hover:bg-brand-hover hover:cursor-pointer text-white bg-brand rounded-md py-1.5 px-3 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                        {loading ? "Sending..." : "Send Request"}
                    </button>
                </div>
                {message && (
                    <p className={`text-xs ${message.type === "ok" ? "text-online" : "text-danger"}`}>
                        {message.text}
                    </p>
                )}
            </div>
        </>
    )
}