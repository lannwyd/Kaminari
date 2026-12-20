import { useAuth } from "../store/useAuth"
import { useMembers } from "../store/useMembers"
import { useFriends } from "../store/useFriends"
import { useDms } from "../store/useDms"
import { useStore } from "../store/useStore"
import { patchUserInCache, type UserProfilePatch } from "./chatCache"

type Listener = (user: UserProfilePatch) => void
const listeners = new Set<Listener>()

/** Subscribe active message lists to immediate profile/avatar changes. */
export function onUserUpdated(fn: Listener): () => void {
    listeners.add(fn)
    return () => listeners.delete(fn)
}

/**
 * Propagate an updated user profile immediately across auth state, sidebars,
 * friend lists, members, cached chats, and active message views.
 */
export function applyUserUpdate(user: UserProfilePatch): void {
    const auth = useAuth.getState()
    if (auth.user?.id === user.id) {
        auth.updateUser({
            ...auth.user,
            username: user.username,
            ...(user.avatar !== undefined ? { avatar: user.avatar } : {}),
        })
    }

    useMembers.getState().patchUser(user)
    useFriends.getState().patchUser(user)
    useDms.getState().patchUser(user)
    useStore.getState().patchDmUser(user)
    patchUserInCache(user)

    listeners.forEach((fn) => fn(user))
}
