import type { ChatMessage } from "../components/chat/Message"

export interface UserProfilePatch {
    id: string
    username: string
    avatar?: string | null
}

interface CacheEntry {
    messages: ChatMessage[]
    hasMore: boolean
}

const MAX_CACHED_CHATS = 25
const cache = new Map<string, CacheEntry>()

/** Read cached messages for a conversation key, refreshing its MRU order. */
export function getCachedChat(key: string): CacheEntry | undefined {
    const entry = cache.get(key)
    if (!entry) return undefined
    cache.delete(key)
    cache.set(key, entry)
    return entry
}

/** Store the latest message snapshot for a conversation key (bounded MRU). */
export function setCachedChat(key: string, entry: CacheEntry): void {
    if (cache.has(key)) cache.delete(key)
    cache.set(key, entry)
    if (cache.size > MAX_CACHED_CHATS) {
        const oldestKey = cache.keys().next().value
        if (oldestKey !== undefined) cache.delete(oldestKey)
    }
}

/** Update matching message author metadata inside a message array cleanly. */
export function applyUserPatchToMessages(messages: ChatMessage[], u: UserProfilePatch): ChatMessage[] {
    let changed = false
    const next = messages.map((m) => {
        if (m.user.id !== u.id) return m
        changed = true
        return {
            ...m,
            user: {
                ...m.user,
                username: u.username,
                ...(u.avatar !== undefined ? { avatar: u.avatar } : {}),
            },
        }
    })
    return changed ? next : messages
}

/** Propagate an updated user profile into all cached conversations. */
export function patchUserInCache(u: UserProfilePatch): void {
    for (const [key, entry] of cache.entries()) {
        const updated = applyUserPatchToMessages(entry.messages, u)
        if (updated !== entry.messages) {
            cache.set(key, { ...entry, messages: updated })
        }
    }
}

/** Clear all cached chat conversations (e.g. on logout). */
export function clearChatCache(): void {
    cache.clear()
}
