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
            <div className="flex flex-col p-4 gap-4">
                <div className="flex flex-col gap-2">
                    <p className="text-2xl text-fg">Add a friend</p>
                    <p className="text-fg-2">Use their username to send a friend request</p>
                </div>
                <div className="flex bg-field border border-line p-2 rounded-lg justify-between focus-within:ring-2 focus-within:ring-brand">
                    <input
                        autoFocus
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSend()}
                        placeholder="Enter username..."
                        className="flex-1 outline-none bg-transparent text-fg placeholder:text-fg-muted"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!username.trim() || loading}
                        className="hover:bg-brand-hover hover:cursor-pointer text-white bg-brand rounded-lg py-1 px-3 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                        {loading ? "Sending..." : "Send friend request"}
                    </button>
                </div>
                {message && (
                    <p className={`text-sm ${message.type === "ok" ? "text-online" : "text-danger"}`}>
                        {message.text}
                    </p>
                )}
            </div>
        </>
    )
}