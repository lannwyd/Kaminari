import { UsersRound, ScrollText, AtSign } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import MembersList from '../members/MembersList';
import Message, { type ChatMessage, type MessageAttachment, type MessageReaction } from "./Message";
import MessageInput from "./MessageInput";
import { useStore } from "../../store/useStore";
import { useAuth } from "../../store/useAuth";
import { useMembers } from "../../store/useMembers";
import { useToast } from "../../store/useToast";
import { useUnread } from "../../store/useUnread";
import { api } from "../../lib/api";
import { socket } from "../../lib/socket"
import type { DirectMessage } from "../../store/useDms";
import { usePermissions } from "../../hooks/usePermissions";

interface ChatAreaProps {
    isDM?: boolean
}

type FullDM = DirectMessage & {
    updatedAt?: string | null
    attachments?: MessageAttachment[]
    replyTo?: { id: string; content: string; username: string } | null
}

const ChatArea = ({ isDM }: ChatAreaProps) => {
    const selectedChannel = useStore((s) => s.selectedChannel)
    const selectedDM = useStore((s) => s.selectedDM)
    const me = useAuth((s) => s.user)
    const members = useMembers((s) => s.members)
    const { isAdmin } = usePermissions()

    const channelId = isDM ? undefined : selectedChannel?.id
    const dmUserId = isDM ? selectedDM?.id : undefined

    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [hasMore, setHasMore] = useState(false)
    const [loading, setLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [showMembers, setShowMembers] = useState(true)
    const [replyTo, setReplyTo] = useState<{ id: string; username: string; content: string } | null>(null)
    const [typingIds, setTypingIds] = useState<string[]>([])

    const typingTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const bottomRef = useRef<HTMLDivElement>(null)
    const skipNextAutoScroll = useRef(false)

    const toChatMessage = (m: FullDM): ChatMessage => {
        const mine = m.senderId === me?.id
        return {
            id: m.id,
            content: m.content,
            createdAt: m.createdAt,
            updatedAt: m.updatedAt ?? null,
            attachments: m.attachments ?? [],
            replyTo: m.replyTo ?? null,
            user: mine
                ? { id: me!.id, username: me!.username, avatar: me!.avatar }
                : { id: selectedDM!.id, username: selectedDM!.username, avatar: selectedDM!.avatar }
        }
    }

    useEffect(() => {
        setMessages([])
        setHasMore(false)
        setReplyTo(null)
        if (!channelId) return

        let cancelled = false
        setLoading(true)
        void useUnread.getState().markChannelRead(channelId)

        api.get(`/channels/${channelId}/messages`)
            .then((res) => {
                if (cancelled) return
                const list = Array.isArray(res.data) ? res.data : (res.data?.messages ?? [])
                setMessages(list)
                setHasMore(Boolean(res.data?.hasMore))
            })
            .catch((err: any) => {
                console.error(err)
                if (!cancelled) useToast.getState().error(err.response?.data?.message ?? "Failed to load messages")
            })
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [channelId])

    useEffect(() => {
        setMessages([])
        setHasMore(false)
        setReplyTo(null)
        if (!dmUserId) return

        let cancelled = false
        setLoading(true)
        void useUnread.getState().markDmRead(dmUserId)

        api.get(`/users/${dmUserId}/messages`)
            .then((res) => {
                if (cancelled) return
                const list: FullDM[] = Array.isArray(res.data) ? res.data : (res.data?.messages ?? [])
                setMessages(list.map(toChatMessage))
                setHasMore(Boolean(res.data?.hasMore))
            })
            .catch((err: any) => {
                console.error(err)
                if (!cancelled) useToast.getState().error(err.response?.data?.message ?? "Failed to load conversation")
            })
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [dmUserId])

    useEffect(() => {
        if (skipNextAutoScroll.current) {
            skipNextAutoScroll.current = false
            return
        }
        bottomRef.current?.scrollIntoView()
    }, [messages])

    const loadOlder = async () => {
        if (loadingMore || !hasMore || messages.length === 0) return
        const oldest = messages[0]?.createdAt
        if (!oldest) return

        const el = scrollContainerRef.current
        const prevHeight = el?.scrollHeight ?? 0

        setLoadingMore(true)
        try {
            if (channelId) {
                const res = await api.get(`/channels/${channelId}/messages`, { params: { before: oldest } })
                const older: ChatMessage[] = res.data?.messages ?? []
                skipNextAutoScroll.current = true
                setMessages((prev) => [...older, ...prev])
                setHasMore(Boolean(res.data?.hasMore))
            } else if (dmUserId) {
                const res = await api.get(`/users/${dmUserId}/messages`, { params: { before: oldest } })
                const older: ChatMessage[] = (res.data?.messages ?? []).map(toChatMessage)
                skipNextAutoScroll.current = true
                setMessages((prev) => [...older, ...prev])
                setHasMore(Boolean(res.data?.hasMore))
            }
            requestAnimationFrame(() => {
                if (el) el.scrollTop = el.scrollHeight - prevHeight
            })
        } catch (err: any) {
            useToast.getState().error(err.response?.data?.message ?? "Failed to load earlier messages")
        } finally {
            setLoadingMore(false)
        }
    }

    const clearTypingFor = (uid: string) => {
        const timer = typingTimers.current.get(uid)
        if (timer) {
            clearTimeout(timer)
            typingTimers.current.delete(uid)
        }
        setTypingIds((prev) => prev.filter((id) => id !== uid))
    }

    useEffect(() => {
        setTypingIds([])
        typingTimers.current.forEach((t) => clearTimeout(t))
        typingTimers.current.clear()

        if (!channelId) return

        type Live = ChatMessage & { channelId: string }

        const join = () => socket.emit("channel:join", channelId)
        join()
        socket.on("connect", join)

        const onNew = (msg: Live) => {
            if (msg.channelId !== channelId) return
            clearTypingFor(msg.user.id)
            setMessages((prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg])
            if (msg.user.id !== me?.id) void useUnread.getState().markChannelRead(channelId)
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
        }

        const onReaction = (data: { messageId: string; channelId: string; reactions: MessageReaction[] }) => {
            if (data.channelId !== channelId) return
            setMessages((prev) => prev.map((m) =>
                m.id === data.messageId ? { ...m, reactions: data.reactions } : m
            ))
        }

        const onTypingStart = (d: { userId: string; channelId: string }) => {
            if (d.channelId !== channelId || d.userId === me?.id) return
            setTypingIds((prev) => (prev.includes(d.userId) ? prev : [...prev, d.userId]))
            const old = typingTimers.current.get(d.userId)
            if (old) clearTimeout(old)
            typingTimers.current.set(d.userId, setTimeout(() => clearTypingFor(d.userId), 5000))
        }

        const onTypingStop = (d: { userId: string; channelId: string }) => {
            if (d.channelId !== channelId) return
            clearTypingFor(d.userId)
        }

        socket.on("message:new", onNew)
        socket.on("message:update", onUpdate)
        socket.on("message:delete", onDelete)
        socket.on("message:reaction", onReaction)
        socket.on("typing:start", onTypingStart)
        socket.on("typing:stop", onTypingStop)

        return () => {
            socket.emit("channel:leave", channelId)
            socket.off("connect", join)
            socket.off("message:new", onNew)
            socket.off("message:update", onUpdate)
            socket.off("message:delete", onDelete)
            socket.off("message:reaction", onReaction)
            socket.off("typing:start", onTypingStart)
            socket.off("typing:stop", onTypingStop)
            typingTimers.current.forEach((t) => clearTimeout(t))
            typingTimers.current.clear()
        }
    }, [channelId, me?.id])

    useEffect(() => {
        if (!dmUserId) return

        const onDm = (m: FullDM) => {
            const belongs =
                (m.senderId === dmUserId && m.receiverId === me?.id) ||
                (m.senderId === me?.id && m.receiverId === dmUserId)
            if (!belongs) return
            setMessages((prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, toChatMessage(m)])
            if (m.senderId === dmUserId) void useUnread.getState().markDmRead(dmUserId)
        }

        const onDmUpdate = (m: FullDM) => {
            const belongs =
                (m.senderId === dmUserId && m.receiverId === me?.id) ||
                (m.senderId === me?.id && m.receiverId === dmUserId)
            if (!belongs) return
            setMessages((prev) => prev.map((x) =>
                x.id === m.id ? { ...x, content: m.content, updatedAt: m.updatedAt ?? null } : x
            ))
        }

        const onDmDelete = (d: { id: string; senderId: string; receiverId: string }) => {
            const belongs =
                (d.senderId === dmUserId && d.receiverId === me?.id) ||
                (d.senderId === me?.id && d.receiverId === dmUserId)
            if (!belongs) return
            setMessages((prev) => prev.filter((x) => x.id !== d.id))
        }

        socket.on("dm:new", onDm)
        socket.on("dm:update", onDmUpdate)
        socket.on("dm:delete", onDmDelete)
        return () => {
            socket.off("dm:new", onDm)
            socket.off("dm:update", onDmUpdate)
            socket.off("dm:delete", onDmDelete)
        }
    }, [dmUserId, me?.id])

    const handleTyping = useCallback((active: boolean) => {
        if (!channelId) return
        socket.emit(active ? "typing:start" : "typing:stop", channelId)
    }, [channelId])

    const handleSend = async (content: string, atts: MessageAttachment[]) => {
        const payload = {
            content,
            ...(replyTo ? { replyToId: replyTo.id } : {}),
            ...(atts.length > 0 ? { attachments: atts } : {}),
        }
        if (channelId) {
            const res = await api.post(`/channels/${channelId}/messages`, payload)
            setMessages((prev) => prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data])
            setReplyTo(null)
        } else if (dmUserId) {
            const res = await api.post(`/users/${dmUserId}/messages`, payload)
            setMessages((prev) => prev.some((m) => m.id === res.data.id) ? prev : [...prev, toChatMessage(res.data)])
            setReplyTo(null)
        }
    }

    const handleEdit = async (id: string, content: string) => {
        if (isDM) {
            const res = await api.patch(`/dms/${id}`, { content })
            setMessages((prev) => prev.map((m) =>
                m.id === id ? { ...m, content: res.data.content, updatedAt: res.data.updatedAt } : m
            ))
            return
        }
        const res = await api.patch(`/messages/${id}`, { content })
        setMessages((prev) => prev.map((m) =>
            m.id === id ? { ...m, content: res.data.content, updatedAt: res.data.updatedAt } : m
        ))
    }

    const handleDelete = async (id: string) => {
        if (isDM) {
            await api.delete(`/dms/${id}`)
            setMessages((prev) => prev.filter((m) => m.id !== id))
            return
        }
        await api.delete(`/messages/${id}`)
        setMessages((prev) => prev.filter((m) => m.id !== id))
    }

    const handleReact = async (id: string, emoji: string) => {
        const res = await api.post(`/messages/${id}/reactions`, { emoji })
        setMessages((prev) => prev.map((m) =>
            m.id === id ? { ...m, reactions: res.data.reactions } : m
        ))
    }

    const typingNames = typingIds
        .map((id) => members.find((m) => m.user.id === id)?.user.username)
        .filter((name): name is string => Boolean(name))

    const typingLabel = typingNames.length === 0
        ? ""
        : typingNames.length === 1
            ? `${typingNames[0]} is typing...`
            : typingNames.length === 2
                ? `${typingNames[0]} and ${typingNames[1]} are typing...`
                : "Several people are typing..."

    const title = isDM ? selectedDM?.username ?? "Direct Message" : selectedChannel?.name ?? "No channel"

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex flex-row items-center justify-between border-b border-line p-2 shrink-0">
                <div className="flex flex-row gap-2.5 items-center rounded-lg p-2">
                    {isDM
                        ? <AtSign size={20} className="text-fg" />
                        : <ScrollText size={20} className="text-fg" />
                    }
                    <p className="text-fg text-sm">{title}</p>
                </div>
                <div className="flex items-center gap-4">
                    {!isDM && (
                        <button
                            type="button"
                            onClick={() => setShowMembers((v) => !v)}
                            title={showMembers ? "Hide members" : "Show members"}
                            className={`p-1.5 rounded-lg hover:bg-hover cursor-pointer transition ${showMembers ? "bg-hover text-fg" : "bg-surface text-fg-2"}`}
                        >
                            <UsersRound size={20} />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex flex-row flex-1 overflow-hidden">
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div ref={scrollContainerRef} className="flex-1 overflow-y-auto no-scrollbar px-4">
                        {hasMore ? (
                            <div className="flex justify-center py-4">
                                <button
                                    type="button"
                                    onClick={() => void loadOlder()}
                                    disabled={loadingMore}
                                    className="px-3.5 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-xs text-fg-2 cursor-pointer disabled:opacity-50"
                                >
                                    {loadingMore ? "Loading..." : "Load earlier messages"}
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col justify-center items-center py-6">
                                <p className="text-3xl text-fg w-[50%] text-center p-2">
                                    {isDM ? selectedDM?.username ?? "" : `Welcome to #${selectedChannel?.name ?? ""}`}
                                </p>
                                <p className="text-xl w-[50%] text-center text-fg-2">
                                    {isDM ? "This is the start of your conversation" : "This is the start of the channel"}
                                </p>
                            </div>
                        )}

                        {loading && <p className="text-center text-fg-muted text-sm py-4">Loading...</p>}

                        <div className="flex flex-col gap-3 pb-4">
                            {messages.map((msg) => {
                                const mine = msg.user.id === me?.id
                                return (
                                    <Message
                                        key={msg.id}
                                        message={msg}
                                        myId={me?.id}
                                        canEdit={mine}
                                        canDelete={isDM ? mine : (mine || isAdmin)}
                                        canReact={!isDM}
                                        onReply={(m) => setReplyTo({ id: m.id, username: m.user.username, content: m.content })}
                                        onReact={handleReact}
                                        onEdit={handleEdit}
                                        onDelete={handleDelete}
                                    />
                                )
                            })}
                        </div>
                        <div ref={bottomRef} />
                    </div>

                    {typingLabel && (
                        <p className="px-5 pb-0.5 text-xs text-fg-muted italic shrink-0">{typingLabel}</p>
                    )}

                    <MessageInput
                        placeholder={isDM ? `Message @${selectedDM?.username ?? ""}` : `Message #${selectedChannel?.name ?? ""}`}
                        disabled={!channelId && !dmUserId}
                        replyTo={replyTo}
                        onCancelReply={() => setReplyTo(null)}
                        onSend={handleSend}
                        onTyping={!isDM && channelId ? handleTyping : undefined}
                    />
                </div>
                {!isDM && showMembers && <MembersList />}
            </div>
        </div>
    )
}

export default ChatArea
