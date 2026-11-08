import { UsersRound, ScrollText, Search, AtSign } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import MembersList from '../members/MembersList';
import Message, { type ChatMessage } from "./Message";
import MessageInput from "./MessageInput";
import { useStore } from "../../store/useStore";
import { useAuth } from "../../store/useAuth";
import { api } from "../../lib/api";
import { socket } from "../../lib/socket"
import type { DirectMessage } from "../../store/useDms";
import { usePermissions } from "../../hooks/usePermissions";


interface ChatAreaProps {
    isDM?: boolean
}

const ChatArea = ({ isDM }: ChatAreaProps) => {
    const selectedChannel = useStore((s) => s.selectedChannel)
    const selectedDM = useStore((s) => s.selectedDM)
    const me = useAuth((s) => s.user)
    const { isAdmin } = usePermissions()


    const channelId = isDM ? undefined : selectedChannel?.id
    const dmUserId = isDM ? selectedDM?.id : undefined

    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [loading, setLoading] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const bottomRef = useRef<HTMLDivElement>(null)

    const toChatMessage = (m: DirectMessage): ChatMessage => {
        const mine = m.senderId === me?.id
        return {
            id: m.id,
            content: m.content,
            createdAt: m.createdAt,
            user: mine
                ? { id: me!.id, username: me!.username, avatar: me!.avatar }
                : { id: selectedDM!.id, username: selectedDM!.username, avatar: selectedDM!.avatar }
        }
    }

    useEffect(() => {
        setMessages([])
        setEditingId(null)
        if (!channelId) return

        let cancelled = false
        setLoading(true)

        api.get(`/channels/${channelId}/messages`)
            .then((res) => { if (!cancelled) setMessages(res.data) })
            .catch((err) => console.error(err))
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [channelId])

    useEffect(() => {
        if (!dmUserId) return
        setMessages([])
        setEditingId(null)

        let cancelled = false
        setLoading(true)

        api.get(`/users/${dmUserId}/messages`)
            .then((res) => {
                if (!cancelled) setMessages((res.data as DirectMessage[]).map(toChatMessage))
            })
            .catch((err) => console.error(err))
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [dmUserId])

    useEffect(() => {
        bottomRef.current?.scrollIntoView()
    }, [messages])

    useEffect(() => {
        if (!editingId) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setEditingId(null)
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [editingId])

    useEffect(() => {
        if (!channelId) return

        type Live = ChatMessage & { channelId: string }

        const join = () => socket.emit("channel:join", channelId)
        join()
        socket.on("connect", join)

        const onNew = (msg: Live) => {
            if (msg.channelId !== channelId) return
            setMessages((prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg])
        }

        const onUpdate = (msg: { id: string; content: string; updatedAt: string; channelId: string }) => {
            if (msg.channelId !== channelId) return
            setMessages((prev) => prev.map((m) =>
                m.id === msg.id ? { ...m, content: msg.content, updatedAt: msg.updatedAt } : m
            ))
        }

        const onDelete = (data: { id: string; channelId: string }) => {
            if (data.channelId !== channelId) return
            setMessages((prev) => prev.filter((m) => m.id !== data.id))
            setEditingId((prev) => (prev === data.id ? null : prev))
        }

        socket.on("message:new", onNew)
        socket.on("message:update", onUpdate)
        socket.on("message:delete", onDelete)

        return () => {
            socket.emit("channel:leave", channelId)
            socket.off("connect", join)
            socket.off("message:new", onNew)
            socket.off("message:update", onUpdate)
            socket.off("message:delete", onDelete)
        }
    }, [channelId])

    useEffect(() => {
        if (!dmUserId) return

        const onDm = (m: DirectMessage) => {
            const belongs =
                (m.senderId === dmUserId && m.receiverId === me?.id) ||
                (m.senderId === me?.id && m.receiverId === dmUserId)
            if (!belongs) return
            setMessages((prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, toChatMessage(m)])
        }

        socket.on("dm:new", onDm)
        return () => { socket.off("dm:new", onDm) }
    }, [dmUserId])

    const handleSend = async (content: string) => {
        if (channelId) {
            const res = await api.post(`/channels/${channelId}/messages`, { content })
            setMessages((prev) => prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data])
        } else if (dmUserId) {
            const res = await api.post(`/users/${dmUserId}/messages`, { content })
            setMessages((prev) => prev.some((m) => m.id === res.data.id) ? prev : [...prev, toChatMessage(res.data)])
        }
    }

    const handleEdit = async (id: string, content: string) => {
        const res = await api.patch(`/messages/${id}`, { content })
        setMessages((prev) => prev.map((m) =>
            m.id === id ? { ...m, content: res.data.content, updatedAt: res.data.updatedAt } : m
        ))
        setEditingId(null)
    }

    const handleCancelEdit = () => {
        setEditingId(null)
    }

    const handleDelete = async (id: string) => {
        await api.delete(`/messages/${id}`)
        setMessages((prev) => prev.filter((m) => m.id !== id))
        if (editingId === id) setEditingId(null)
    }

    const title = isDM ? selectedDM?.username ?? "Direct Message" : selectedChannel?.name ?? "No channel"

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex flex-row items-center justify-between border-b border-gray-700 p-2 shrink-0">
                <div className="flex flex-row gap-2.5 items-center rounded-lg p-2">
                    {isDM
                        ? <AtSign size={20} color="#ffffff" />
                        : <ScrollText size={20} color="#ffffff" />
                    }
                    <p className="text-white text-sm">{title}</p>
                </div>
                <div className="flex items-center gap-4">
                    {!isDM && (
                        <div className="p-1.5 bg-gray-800 rounded-lg hover:bg-gray-700 hover:cursor-pointer">
                            <UsersRound />
                        </div>
                    )}
                    <div className="flex flex-row items-center gap-2 bg-gray-900 rounded-lg py-2 px-3 focus-within:ring-2 focus-within:ring-indigo-700">
                        <Search className="w-4 h-4 text-gray-500 shrink-0" />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="bg-transparent text-white text-sm outline-none w-full placeholder-gray-500"
                        />
                    </div>
                </div>
            </div>

            <div className="flex flex-row flex-1 overflow-hidden">
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto no-scrollbar px-4">
                        <div className="flex flex-col justify-center items-center py-6">
                            <p className="text-3xl w-[50%] text-center p-2">
                                {isDM ? selectedDM?.username ?? "" : `Welcome to #${selectedChannel?.name ?? ""}`}
                            </p>
                            <p className="text-xl w-[50%] text-center text-gray-400">
                                {isDM ? "This is the start of your conversation" : "This is the start of the channel"}
                            </p>
                        </div>

                        {loading && <p className="text-center text-gray-500 text-sm py-4">Loading...</p>}

                        <div className="flex flex-col gap-4 pb-4">
                            {messages.map((msg) => {
                                const mine = msg.user.id === me?.id
                                return (
                                    <Message
                                        key={msg.id}
                                        message={msg}
                                        canEdit={!isDM && mine}
                                        canDelete={!isDM && (mine || isAdmin)}
                                        isEditing={editingId === msg.id}
                                        onStartEdit={() => setEditingId(msg.id)}
                                        onCancelEdit={handleCancelEdit}
                                        onEdit={handleEdit}
                                        onDelete={handleDelete}
                                    />
                                )
                            })}
                        </div>
                        <div ref={bottomRef} />
                    </div>

                    <MessageInput
                        placeholder={isDM ? `Message @${selectedDM?.username ?? ""}` : `Message #${selectedChannel?.name ?? ""}`}
                        disabled={!channelId && !dmUserId}
                        onSend={handleSend}
                    />
                </div>
                {!isDM && <MembersList />}
            </div>
        </div>
    )
}

export default ChatArea