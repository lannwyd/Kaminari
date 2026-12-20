import { Copy, Check, UserRoundPlus, UserMinus, ShieldCheck, ShieldOff, ShieldBan, Crown, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "../../store/useStore";
import { usePresence } from "../../store/usePresence";
import { useMembers, type Member } from "../../store/useMembers";
import { usePermissions } from "../../hooks/usePermissions";
import { useToast } from "../../store/useToast";
import { api } from "../../lib/api";
import Avatar from "../Avatar";

const EMPTY: Member[] = []

interface ProfileProps {
    member: Member
    serverId: string
    label: string
    online: boolean
    isMe: boolean
    canKick: boolean
    canChangeRole: boolean
    onClose: () => void
}

const MemberProfile = ({ member, serverId, label, online, isMe, canKick, canChangeRole, onClose }: ProfileProps) => {
    const kick = useMembers((s) => s.kick)
    const setRole = useMembers((s) => s.setRole)
    const removeMember = useMembers((s) => s.removeMember)
    const patchServer = useStore((s) => s.patchServer)
    const toast = useToast()

    const [copied, setCopied] = useState(false)
    const [request, setRequest] = useState<"idle" | "sending" | "sent">("idle")
    const [confirmKick, setConfirmKick] = useState(false)
    const [confirmBan, setConfirmBan] = useState(false)
    const [confirmTransfer, setConfirmTransfer] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    const handleCopy = async () => {
        await navigator.clipboard.writeText(member.user.id)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
    }

    const handleFriendRequest = async () => {
        if (request !== "idle") return
        setRequest("sending")
        setError("")
        try {
            await api.post("/friends", { username: member.user.username })
            setRequest("sent")
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to send request")
            setRequest("idle")
        }
    }

    const handleRole = async () => {
        if (busy) return
        setBusy(true)
        setError("")
        try {
            await setRole(serverId, member.user.id, member.role === "ADMIN" ? "MEMBER" : "ADMIN")
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to change role")
        } finally {
            setBusy(false)
        }
    }

    const handleKick = async () => {
        if (!confirmKick) {
            setConfirmKick(true)
            setConfirmBan(false)
            return
        }
        if (busy) return
        setBusy(true)
        setError("")
        try {
            await kick(serverId, member.user.id)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to kick member")
            setConfirmKick(false)
            setBusy(false)
        }
    }

    const handleBan = async () => {
        if (!confirmBan) {
            setConfirmBan(true)
            setConfirmKick(false)
            return
        }
        if (busy) return
        setBusy(true)
        setError("")
        try {
            await api.post(`/servers/${serverId}/bans/${member.user.id}`, {})
            removeMember(serverId, member.user.id)
            toast.info(`${member.user.username} banned`)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to ban member")
            setConfirmBan(false)
            setBusy(false)
        }
    }

    const handleTransferOwnership = async () => {
        if (!confirmTransfer) {
            setConfirmTransfer(true)
            return
        }
        if (busy) return
        setBusy(true)
        setError("")
        try {
            const res = await api.post(`/servers/${serverId}/transfer`, { memberId: member.user.id })
            patchServer(res.data)
            toast.success(`Transferred ownership to ${member.user.username}`)
            onClose()
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Failed to transfer ownership")
            setConfirmTransfer(false)
            setBusy(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-raised border border-line rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-fg font-semibold text-lg">Profile</p>
                    <button onClick={onClose} className="text-fg-muted hover:text-fg transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col items-center gap-2">
                    <div className="relative">
                        <Avatar src={member.user.avatar} size="w-20 h-20" />
                        <div className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-raised ${online ? "bg-online" : "bg-fg-muted"}`} />
                    </div>
                    <p className="text-fg font-semibold text-lg">{member.user.username}</p>
                    <p className="text-xs text-fg-muted uppercase">{label}</p>
                    <p className={`text-xs ${online ? "text-online" : "text-fg-muted"}`}>
                        {online ? "Online" : "Offline"}
                    </p>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-line">
                    <button
                        onClick={handleCopy}
                        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-sm w-full"
                    >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? "Copied" : "Copy User ID"}
                    </button>

                    {!isMe && (
                        <button
                            onClick={handleFriendRequest}
                            disabled={request !== "idle"}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-brand/20 text-brand-text text-sm w-full disabled:opacity-60"
                        >
                            <UserRoundPlus size={14} />
                            {request === "sent" ? "Request sent" : request === "sending" ? "Sending..." : "Send Friend Request"}
                        </button>
                    )}

                    {canChangeRole && (
                        <>
                            <button
                                onClick={handleRole}
                                disabled={busy}
                                className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-fg text-sm w-full disabled:opacity-60"
                            >
                                {member.role === "ADMIN"
                                    ? <><ShieldOff size={14} /> Remove admin</>
                                    : <><ShieldCheck size={14} /> Make admin</>
                                }
                            </button>
                            <button
                                onClick={() => void handleTransferOwnership()}
                                disabled={busy}
                                className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover text-fg-2 hover:text-brand-text text-sm w-full disabled:opacity-60"
                            >
                                <Crown size={14} />
                                {confirmTransfer ? "Click again to confirm transfer" : "Transfer ownership"}
                            </button>
                        </>
                    )}

                    {canKick && (
                        <>
                            <button
                                onClick={handleKick}
                                disabled={busy}
                                className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-danger/20 text-danger text-sm w-full disabled:opacity-60"
                            >
                                <UserMinus size={14} />
                                {confirmKick ? "Click again to confirm kick" : "Kick from server"}
                            </button>
                            <button
                                onClick={() => void handleBan()}
                                disabled={busy}
                                className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-danger/20 text-danger text-sm w-full disabled:opacity-60"
                            >
                                <ShieldBan size={14} />
                                {confirmBan ? "Click again to confirm ban" : "Ban from server"}
                            </button>
                        </>
                    )}

                    {error && <p className="text-danger text-xs">{error}</p>}
                </div>
            </div>
        </div>
    )
}

const MemberRow = ({ member, label, online, onClick }: {
    member: Member
    label: string
    online: boolean
    onClick: () => void
}) => (
    <div
        onClick={onClick}
        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-hover cursor-pointer"
    >
        <div className="relative shrink-0">
            <Avatar src={member.user.avatar} size="w-8 h-8" faded={!online} />
            <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-surface ${online ? "bg-online" : "bg-fg-muted"}`} />
        </div>
        <div className="min-w-0">
            <p className={`text-xs font-medium truncate ${online ? "text-fg" : "text-fg-muted"}`}>{member.user.username}</p>
            <p className="text-xs text-fg-muted">{label}</p>
        </div>
    </div>
)

const MembersList = () => {
    const serverId = useStore((s) => s.selectedServer?.id)
    const onlineIds = usePresence((s) => s.onlineIds)
    const members = useMembers((s) => (s.serverId === serverId ? s.members : EMPTY))
    const { myId, ownerId, isOwner, isAdmin } = usePermissions()

    const [selectedId, setSelectedId] = useState<string | null>(null)
    const selected = members.find((m) => m.user.id === selectedId) ?? null

    const isOnline = (m: Member) => onlineIds.includes(m.user.id)
    const labelOf = (m: Member) => (m.user.id === ownerId ? "OWNER" : m.role)

    const online = members.filter(isOnline)
    const offline = members.filter((m) => !isOnline(m))

    const profileProps = (m: Member) => {
        const isMe = m.user.id === myId
        const isOwnerTarget = m.user.id === ownerId
        return {
            isMe,
            canKick: isAdmin && !isMe && !isOwnerTarget && (m.role !== "ADMIN" || isOwner),
            canChangeRole: isOwner && !isMe && !isOwnerTarget,
        }
    }

    return (
        <>
            {selected && serverId && (
                <MemberProfile
                    member={selected}
                    serverId={serverId}
                    label={labelOf(selected)}
                    online={isOnline(selected)}
                    {...profileProps(selected)}
                    onClose={() => setSelectedId(null)}
                />
            )}
            <div className="w-56 bg-base/40 flex flex-col overflow-y-auto border-l border-line p-3 shrink-0">
                <p className="text-[11px] text-fg-muted uppercase tracking-wider font-semibold px-2 mb-1.5">Online — {online.length}</p>
                {online.map((m) => (
                    <MemberRow key={m.id} member={m} label={labelOf(m)} online onClick={() => setSelectedId(m.user.id)} />
                ))}

                <p className="text-[11px] text-fg-muted uppercase tracking-wider font-semibold px-2 mt-4 mb-1.5">Offline — {offline.length}</p>
                {offline.map((m) => (
                    <MemberRow key={m.id} member={m} label={labelOf(m)} online={false} onClick={() => setSelectedId(m.user.id)} />
                ))}
            </div>
        </>
    )
}

export default MembersList