import { Copy, Check, UserRoundPlus, UserMinus, ShieldCheck, ShieldOff, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "../../store/useStore";
import { usePresence } from "../../store/usePresence";
import { useMembers, type Member } from "../../store/useMembers";
import { usePermissions } from "../../hooks/usePermissions";
import { api } from "../../lib/api";

const EMPTY: Member[] = []

const Avatar = ({ src, size, faded }: { src?: string | null; size: string; faded?: boolean }) =>
    src
        ? <img src={src} alt="" className={`${size} rounded-full object-cover ${faded ? "opacity-50" : ""}`} />
        : <div className={`${size} rounded-full bg-gray-600 ${faded ? "opacity-50" : ""}`} />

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

    const [copied, setCopied] = useState(false)
    const [request, setRequest] = useState<"idle" | "sending" | "sent">("idle")
    const [confirmKick, setConfirmKick] = useState(false)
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

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 flex flex-col gap-4 shadow-2xl">
                <div className="flex flex-row items-center justify-between">
                    <p className="text-white font-semibold text-lg">Profile</p>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                        <X size={18} />
                    </button>
                </div>

                <div className="flex flex-col items-center gap-2">
                    <div className="relative">
                        <Avatar src={member.user.avatar} size="w-20 h-20" />
                        <div className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-gray-900 ${online ? "bg-green-500" : "bg-gray-500"}`} />
                    </div>
                    <p className="text-white font-semibold text-lg">{member.user.username}</p>
                    <p className="text-xs text-gray-500 uppercase">{label}</p>
                    <p className={`text-xs ${online ? "text-green-400" : "text-gray-500"}`}>
                        {online ? "Online" : "Offline"}
                    </p>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-gray-700">
                    <button
                        onClick={handleCopy}
                        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 text-gray-300 text-sm w-full"
                    >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? "Copied" : "Copy User ID"}
                    </button>

                    {!isMe && (
                        <button
                            onClick={handleFriendRequest}
                            disabled={request !== "idle"}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-indigo-600/20 text-indigo-400 text-sm w-full disabled:opacity-60"
                        >
                            <UserRoundPlus size={14} />
                            {request === "sent" ? "Request sent" : request === "sending" ? "Sending..." : "Send Friend Request"}
                        </button>
                    )}

                    {canChangeRole && (
                        <button
                            onClick={handleRole}
                            disabled={busy}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 text-gray-300 text-sm w-full disabled:opacity-60"
                        >
                            {member.role === "ADMIN"
                                ? <><ShieldOff size={14} /> Remove admin</>
                                : <><ShieldCheck size={14} /> Make admin</>
                            }
                        </button>
                    )}

                    {canKick && (
                        <button
                            onClick={handleKick}
                            disabled={busy}
                            className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-red-500/20 text-red-400 text-sm w-full disabled:opacity-60"
                        >
                            <UserMinus size={14} />
                            {confirmKick ? "Click again to confirm" : "Kick from server"}
                        </button>
                    )}

                    {error && <p className="text-red-400 text-xs">{error}</p>}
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
        className="flex flex-row items-center gap-2 p-2 rounded-lg hover:bg-gray-700 cursor-pointer"
    >
        <div className="relative shrink-0">
            <Avatar src={member.user.avatar} size="w-8 h-8" faded={!online} />
            <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-gray-800 ${online ? "bg-green-500" : "bg-gray-500"}`} />
        </div>
        <div className="min-w-0">
            <p className={`text-xs font-medium truncate ${online ? "text-white" : "text-gray-500"}`}>{member.user.username}</p>
            <p className={`text-xs ${online ? "text-gray-500" : "text-gray-600"}`}>{label}</p>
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
            <div className="w-44 flex flex-col overflow-y-auto no-scrollbar border-l border-gray-700 p-2">
                <p className="text-xs text-gray-500 uppercase font-semibold px-2 mb-2">Online — {online.length}</p>
                {online.map((m) => (
                    <MemberRow key={m.id} member={m} label={labelOf(m)} online onClick={() => setSelectedId(m.user.id)} />
                ))}

                <p className="text-xs text-gray-500 uppercase font-semibold px-2 mt-4 mb-2">Offline — {offline.length}</p>
                {offline.map((m) => (
                    <MemberRow key={m.id} member={m} label={labelOf(m)} online={false} onClick={() => setSelectedId(m.user.id)} />
                ))}
            </div>
        </>
    )
}

export default MembersList