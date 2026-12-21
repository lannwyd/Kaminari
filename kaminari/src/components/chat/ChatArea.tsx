import { UsersRound, Hash, AtSign, ArrowDown } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import MembersList from '../members/MembersList';
import Message, { type ChatMessage, type MessageAttachment, type MessageReaction } from "./Message";
import MessageInput from "./MessageInput";
import { useStore } from "../../store/useStore";
import { useAuth } from "../../store/useAuth";
import { useMembers } from "../../store/useMembers";
import { useToast } from "../../store/useToast";
import { useUnread } from "../../store/useUnread";
import { useConnection } from "../../store/useConnection";
import { api, getServerUrl, isNetworkError } from "../../lib/api";
import { applyUserPatchToMessages, getCachedChat, setCachedChat } from "../../lib/chatCache";
import { dayKey, formatDayLabel, shouldGroupMessage } from "../../lib/messageFeed";
import { onUserUpdated } from "../../lib/syncUser";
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
    const syncVersion = useConnection((s) => s.syncVersion)

    const channelId = isDM ? undefined : selectedChannel?.id
    const dmUserId = isDM ? selectedDM?.id : undefined

    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [hasMore, setHasMore] = useState(false)
    const [loading, setLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [showMembers, setShowMembers] = useState(true)
    const [replyTo, setReplyTo] = useState<{ id: string; username: string; content: string } | null>(null)
    const [typingIds, setTypingIds] = useState<string[]>([])
    const [showJump, setShowJump] = useState(false)
    const [unseenBelow, setUnseenBelow] = useState(0)

    const typingTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const bottomRef = useRef<HTMLDivElement>(null)
    const skipNextAutoScroll = useRef(false)
    const nearBottomRef = useRef(true)
    const prevChannelRef = useRef<string | undefined>(undefined)
    const prevDmRef = useRef<string | undefined>(undefined)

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

    const cacheKey = channelId
        ? `${getServerUrl()}:c:${channelId}`
        : dmUserId
            ? `${getServerUrl()}:dm:${dmUserId}`
            : null

    const updateMessagesAndCache = useCallback(
        (key: string | null, updater: (prev: ChatMessage[]) => ChatMessage[], nextHasMore?: boolean) => {
            setMessages((prev) => {
                const next = updater(prev)
                if (key) {
                    const prevCache = getCachedChat(key)
                    setCachedChat(key, {
                        messages: next,
                        hasMore: nextHasMore ?? prevCache?.hasMore ?? false,
                    })
                }
                return next
            })
        },
        []
    )

    useEffect(() => {
        return onUserUpdated((u) => {
            setMessages((prev) => applyUserPatchToMessages(prev, u))
        })
    }, [])

    useEffect(() => {
        const targetChanged = prevChannelRef.current !== channelId
        prevChannelRef.current = channelId
        if (!channelId) {
            if (targetChanged) {
                setMessages([])
                setHasMore(false)
                setReplyTo(null)
            }
            return
        }

        const key = `${getServerUrl()}:c:${channelId}`
        const cached = getCachedChat(key)
        if (targetChanged) {
            setReplyTo(null)
            nearBottomRef.current = true
            setShowJump(false)
            setUnseenBelow(0)
            if (cached) {
                setMessages(cached.messages)
                setHasMore(cached.hasMore)
                setLoading(false)
            } else {
                setMessages([])
                setHasMore(false)
                setLoading(true)
            }
        }

        let cancelled = false
        void useUnread.getState().markChannelRead(channelId)

        api.get(`/channels/${channelId}/messages`)
            .then((res) => {
                if (cancelled) return
                const list: ChatMessage[] = Array.isArray(res.data) ? res.data : (res.data?.messages ?? [])
                const more = Boolean(res.data?.hasMore)
                if (cached) skipNextAutoScroll.current = true
                setMessages(list)
                setHasMore(more)
                setCachedChat(key, { messages: list, hasMore: more })
            })
            .catch((err: any) => {
                console.error(err)
                if (!cancelled && !isNetworkError(err)) {
                    useToast.getState().error(err.response?.data?.message ?? "Failed to load messages")
                }
            })
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [channelId, syncVersion])

    useEffect(() => {
        const targetChanged = prevDmRef.current !== dmUserId
        prevDmRef.current = dmUserId
        if (!dmUserId) {
            if (targetChanged) {
                setMessages([])
                setHasMore(false)
                setReplyTo(null)
            }
            return
        }

        const key = `${getServerUrl()}:dm:${dmUserId}`
        const cached = getCachedChat(key)
        if (targetChanged) {
            setReplyTo(null)
            nearBottomRef.current = true
            setShowJump(false)
            setUnseenBelow(0)
            if (cached) {
                setMessages(cached.messages)
                setHasMore(cached.hasMore)
                setLoading(false)
            } else {
                setMessages([])
                setHasMore(false)
                setLoading(true)
            }
        }

        let cancelled = false
        void useUnread.getState().markDmRead(dmUserId)

        api.get(`/users/${dmUserId}/messages`)
            .then((res) => {
                if (cancelled) return
                const rawList: FullDM[] = Array.isArray(res.data) ? res.data : (res.data?.messages ?? [])
                const list = rawList.map(toChatMessage)
                const more = Boolean(res.data?.hasMore)
                if (cached) skipNextAutoScroll.current = true
                setMessages(list)
                setHasMore(more)
                setCachedChat(key, { messages: list, hasMore: more })
            })
            .catch((err: any) => {
                console.error(err)
                if (!cancelled && !isNetworkError(err)) {
                    useToast.getState().error(err.response?.data?.message ?? "Failed to load conversation")
                }
            })
            .finally(() => { if (!cancelled) setLoading(false) })

        return () => { cancelled = true }
    }, [dmUserId, syncVersion])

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
                updateMessagesAndCache(cacheKey, (prev) => [...older, ...prev], Boolean(res.data?.hasMore))
                setHasMore(Boolean(res.data?.hasMore))
            } else if (dmUserId) {
                const res = await api.get(`/users/${dmUserId}/messages`, { params: { before: oldest } })
                const older: ChatMessage[] = (res.data?.messages ?? []).map(toChatMessage)
                skipNextAutoScroll.current = true
                updateMessagesAndCache(cacheKey, (prev) => [...older, ...prev], Boolean(res.data?.hasMore))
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
            if (!nearBottomRef.current && msg.user.id !== me?.id) {
                skipNextAutoScroll.current = true
                setShowJump(true)
                setUnseenBelow((n) => n + 1)
            }
            updateMessagesAndCache(cacheKey, (prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg])
            if (msg.user.id !== me?.id) void useUnread.getState().markChannelRead(channelId)
        }

        const onUpdate = (msg: { id: string; content: string; updatedAt: string; channelId: string }) => {
            if (msg.channelId !== channelId) return
            updateMessagesAndCache(cacheKey, (prev) => prev.map((m) =>
                m.id === msg.id ? { ...m, content: msg.content, updatedAt: msg.updatedAt } : m
            ))
        }

        const onDelete = (data: { id: string; channelId: string }) => {
            if (data.channelId !== channelId) return
            updateMessagesAndCache(cacheKey, (prev) => prev.filter((m) => m.id !== data.id))
        }

        const onReaction = (data: { messageId: string; channelId: string; reactions: MessageReaction[] }) => {
            if (data.channelId !== channelId) return
            updateMessagesAndCache(cacheKey, (prev) => prev.map((m) =>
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
            if (!nearBottomRef.current && m.senderId !== me?.id) {
                skipNextAutoScroll.current = true
                setShowJump(true)
                setUnseenBelow((n) => n + 1)
            }
            updateMessagesAndCache(cacheKey, (prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, toChatMessage(m)])
            if (m.senderId === dmUserId) void useUnread.getState().markDmRead(dmUserId)
        }

        const onDmUpdate = (m: FullDM) => {
            const belongs =
                (m.senderId === dmUserId && m.receiverId === me?.id) ||
                (m.senderId === me?.id && m.receiverId === dmUserId)
            if (!belongs) return
            updateMessagesAndCache(cacheKey, (prev) => prev.map((x) =>
                x.id === m.id ? { ...x, content: m.content, updatedAt: m.updatedAt ?? null } : x
            ))
        }

        const onDmDelete = (d: { id: string; senderId: string; receiverId: string }) => {
            const belongs =
                (d.senderId === dmUserId && d.receiverId === me?.id) ||
                (d.senderId === me?.id && d.receiverId === dmUserId)
            if (!belongs) return
            updateMessagesAndCache(cacheKey, (prev) => prev.filter((x) => x.id !== d.id))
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
            updateMessagesAndCache(cacheKey, (prev) => prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data])
            setReplyTo(null)
        } else if (dmUserId) {
            const res = await api.post(`/users/${dmUserId}/messages`, payload)
            updateMessagesAndCache(cacheKey, (prev) => prev.some((m) => m.id === res.data.id) ? prev : [...prev, toChatMessage(res.data)])
            setReplyTo(null)
        }
    }

    const handleEdit = async (id: string, content: string) => {
        if (isDM) {
            const res = await api.patch(`/dms/${id}`, { content })
            updateMessagesAndCache(cacheKey, (prev) => prev.map((m) =>
                m.id === id ? { ...m, content: res.data.content, updatedAt: res.data.updatedAt } : m
            ))
            return
        }
        const res = await api.patch(`/messages/${id}`, { content })
        updateMessagesAndCache(cacheKey, (prev) => prev.map((m) =>
            m.id === id ? { ...m, content: res.data.content, updatedAt: res.data.updatedAt } : m
        ))
    }

    const handleDelete = async (id: string) => {
        if (isDM) {
            await api.delete(`/dms/${id}`)
            updateMessagesAndCache(cacheKey, (prev) => prev.filter((m) => m.id !== id))
            return
        }
        await api.delete(`/messages/${id}`)
        updateMessagesAndCache(cacheKey, (prev) => prev.filter((m) => m.id !== id))
    }

    const handleReact = async (id: string, emoji: string) => {
        const res = await api.post(`/messages/${id}/reactions`, { emoji })
        updateMessagesAndCache(cacheKey, (prev) => prev.map((m) =>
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

    const handleScroll = () => {
        const el = scrollContainerRef.current
        if (!el) return
        const dist = el.scrollHeight - el.scrollTop - el.clientHeight
        const near = dist < 80
        nearBottomRef.current = near
        setShowJump(dist > 220)
        if (near) {
            setUnseenBelow(0)
        }
    }

    const jumpToBottom = () => {
        nearBottomRef.current = true
        setShowJump(false)
        setUnseenBelow(0)
        bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="h-12 flex flex-row items-center justify-between border-b border-line px-4 shrink-0">
                <div className="flex flex-row gap-2 items-center min-w-0">
                    {isDM
                        ? <AtSign size={17} className="text-fg-2 shrink-0" />
                        : <Hash size={17} className="text-fg-2 shrink-0" />
                    }
                    <p className="text-fg text-sm font-semibold tracking-tight truncate">{title}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {!isDM && (
                        <button
                            type="button"
                            onClick={() => setShowMembers((v) => !v)}
                            title={showMembers ? "Hide members" : "Show members"}
                            className={`p-1.5 rounded-lg hover:bg-hover cursor-pointer transition ${showMembers ? "bg-hover text-fg" : "text-fg-2"}`}
                        >
                            <UsersRound size={17} />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex flex-row flex-1 overflow-hidden">
                <div className="relative flex-1 flex flex-col overflow-hidden">
                    <div ref={scrollContainerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4">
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
                            <div className="pt-8 pb-5 mb-4 border-b border-line/70">
                                <p className="text-xl font-bold tracking-tight text-fg truncate">
                                    {isDM ? selectedDM?.username ?? "" : `#${selectedChannel?.name ?? ""}`}
                                </p>
                                <p className="text-xs text-fg-muted mt-1">
                                    {isDM
                                        ? `Direct messages with ${selectedDM?.username ?? "this user"}.`
                                        : `This is the start of #${selectedChannel?.name ?? "channel"}.`}
                                </p>
                            </div>
                        )}

                        {loading && <p className="text-center text-fg-muted text-sm py-4">Loading...</p>}

                        <div className="flex flex-col pb-4">
                            {messages.map((msg, idx) => {
                                const prev = messages[idx - 1]
                                const curDay = dayKey(msg.createdAt)
                                const prevDay = prev ? dayKey(prev.createdAt) : ""
                                const showDivider = Boolean(curDay && curDay !== prevDay)
                                const grouped = shouldGroupMessage(msg, prev, !showDivider)
                                const mine = msg.user.id === me?.id

                                return (
                                    <div key={msg.id}>
                                        {showDivider && (
                                            <div className="flex items-center gap-3 my-4">
                                                <div className="flex-1 h-px bg-line/70" />
                                                <span className="text-[11px] font-medium text-fg-muted px-2">
                                                    {formatDayLabel(msg.createdAt)}
                                                </span>
                                                <div className="flex-1 h-px bg-line/70" />
                                            </div>
                                        )}
                                        <Message
                                            message={msg}
                                            grouped={grouped}
                                            myId={me?.id}
                                            canEdit={mine}
                                            canDelete={isDM ? mine : (mine || isAdmin)}
                                            canReact={!isDM}
                                            onReply={(m) => setReplyTo({ id: m.id, username: m.user.username, content: m.content })}
                                            onReact={handleReact}
                                            onEdit={handleEdit}
                                            onDelete={handleDelete}
                                        />
                                    </div>
                                )
                            })}
                        </div>
                        <div ref={bottomRef} />
                    </div>

                    {showJump && (
                        <button
                            type="button"
                            onClick={jumpToBottom}
                            className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-raised border border-line hover:bg-hover text-xs font-medium text-fg shadow-xl cursor-pointer transition"
                        >
                            <ArrowDown size={13} className="text-brand-text" />
                            {unseenBelow > 0
                                ? `${unseenBelow} new ${unseenBelow === 1 ? "message" : "messages"}`
                                : "Jump to latest"}
                        </button>
                    )}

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
