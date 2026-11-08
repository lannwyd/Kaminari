import { useStore } from "../store/useStore"
import { useAuth } from "../store/useAuth"
import { useMembers } from "../store/useMembers"

export const usePermissions = () => {
    const myId = useAuth((s) => s.user?.id)
    const serverId = useStore((s) => s.selectedServer?.id)
    const ownerId = useStore((s) => s.servers.find((x) => x.id === serverId)?.ownerId)
    const myRole = useMembers((s) =>
        s.serverId === serverId ? s.members.find((m) => m.user.id === myId)?.role : undefined
    )

    return {
        myId,
        ownerId,
        isOwner: !!myId && ownerId === myId,
        isAdmin: myRole === "ADMIN", 
    }
}