import { X, Upload, Trash2, Copy, Check, ShieldBan, Link2, Settings } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { api, resolveAssetUrl } from "../../lib/api"
import { useStore } from "../../store/useStore"
import { useToast } from "../../store/useToast"
import Avatar from "../Avatar"
import ImageAdjustModal from "../ImageAdjustModal"

interface ServerSettingsModalProps {
    serverId: string
    isOwner: boolean
    onClose: () => void
}

interface InviteRow {
    id: string
    code: string
    expiresAt: string | null
    maxUses: number | null
    uses: number
    creatorUsername: string
}

interface BanRow {
    id: string
    userId: string
    reason: string | null
    createdAt: string | null
    username: string
    avatar: string | null
}

type Tab = "overview" | "invites" | "bans"

export default function ServerSettingsModal({ serverId, isOwner, onClose }: ServerSettingsModalProps) {
    const server = useStore((s) => s.servers.find((x) => x.id === serverId))
    const patchServer = useStore((s) => s.patchServer)
    const toast = useToast()

    const [tab, setTab] = useState<Tab>("overview")
    const [name, setName] = useState(server?.name ?? "")
    const [saving, setSaving] = useState(false)
    const [uploadingIcon, setUploadingIcon] = useState(false)
    const [pendingIconFile, setPendingIconFile] = useState<File | null>(null)
    const iconRef = useRef<HTMLInputElement>(null)

    const [invites, setInvites] = useState<InviteRow[]>([])
    const [bans, setBans] = useState<BanRow[]>([])
    const [loadingList, setLoadingList] = useState(false)
    const [copiedCode, setCopiedCode] = useState<string | null>(null)

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !pendingIconFile) onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose, pendingIconFile])

    useEffect(() => {
        if (tab === "invites") {
            setLoadingList(true)
            api.get(`/servers/${serverId}/invites`)
                .then((res) => setInvites(res.data))
                .catch((err: any) => toast.error(err.response?.data?.message ?? "Failed to load invites"))
                .finally(() => setLoadingList(false))
        } else if (tab === "bans") {
            setLoadingList(true)
            api.get(`/servers/${serverId}/bans`)
                .then((res) => setBans(res.data))
                .catch((err: any) => toast.error(err.response?.data?.message ?? "Failed to load bans"))
                .finally(() => setLoadingList(false))
        }
    }, [tab, serverId])

    const handleSaveOverview = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim() || saving) return
        setSaving(true)
        try {
            const res = await api.patch(`/servers/${serverId}`, { name: name.trim() })
            patchServer(res.data)
            toast.success("Server updated")
        } catch (err: any) {
            toast.error(err.response?.data?.message ?? "Failed to update server")
        } finally {
            setSaving(false)
        }
    }

    const handleIconUpload = async (file: File) => {
        setUploadingIcon(true)
        try {
            const form = new FormData()
            form.append("file", file)
            const up = await api.post("/uploads?kind=icon", form, {
                headers: { "Content-Type": "multipart/form-data" },
            })
            const res = await api.patch(`/servers/${serverId}`, { icon: up.data.url })
            patchServer(res.data)
            toast.success("Server icon updated")
        } catch (err: any) {
            toast.error(err.response?.data?.message ?? "Failed to upload icon")
        } finally {
            setUploadingIcon(false)
        }
    }

    const handleRemoveIcon = async () => {
        try {
            const res = await api.patch(`/servers/${serverId}`, { icon: null })
            patchServer(res.data)
            toast.info("Server icon removed")
        } catch (err: any) {
            toast.error(err.response?.data?.message ?? "Failed to remove icon")
        }
    }

    const handleRevokeInvite = async (inviteId: string) => {
        try {
            await api.delete(`/invites/${inviteId}`)
            setInvites((prev) => prev.filter((i) => i.id !== inviteId))
            toast.info("Invite revoked")
        } catch (err: any) {
            toast.error(err.response?.data?.message ?? "Failed to revoke invite")
        }
    }

    const handleUnban = async (userId: string) => {
        try {
            await api.delete(`/servers/${serverId}/bans/${userId}`)
            setBans((prev) => prev.filter((b) => b.userId !== userId))
            toast.info("User unbanned")
        } catch (err: any) {
            toast.error(err.response?.data?.message ?? "Failed to unban user")
        }
    }

    const copyCode = async (code: string) => {
        await navigator.clipboard.writeText(code)
        setCopiedCode(code)
        setTimeout(() => setCopiedCode(null), 1500)
    }

    const navClass = (active: boolean) =>
        `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition w-full text-left ${
            active ? "bg-brand-soft text-fg" : "text-fg-2 hover:bg-hover hover:text-fg"
        }`

    const iconUrl = resolveAssetUrl(server?.icon)

    return (
        <>
            {pendingIconFile && (
                <ImageAdjustModal
                    file={pendingIconFile}
                    shape="rounded"
                    title="Adjust Server Icon"
                    confirmLabel="Save Icon"
                    onCancel={() => setPendingIconFile(null)}
                    onConfirm={async (edited) => {
                        await handleIconUpload(edited)
                        setPendingIconFile(null)
                    }}
                />
            )}
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-raised border border-line rounded-xl w-full max-w-xl h-[460px] flex overflow-hidden shadow-2xl">
                <div className="w-44 bg-base/60 border-r border-line p-3 flex flex-col gap-1 shrink-0">
                    <p className="text-[11px] uppercase font-semibold text-fg-muted px-2 mb-1 truncate">
                        {server?.name ?? "Server"}
                    </p>
                    {isOwner && (
                        <button type="button" onClick={() => setTab("overview")} className={navClass(tab === "overview")}>
                            <Settings size={14} /> Overview
                        </button>
                    )}
                    <button type="button" onClick={() => setTab("invites")} className={navClass(tab === "invites")}>
                        <Link2 size={14} /> Invites
                    </button>
                    <button type="button" onClick={() => setTab("bans")} className={navClass(tab === "bans")}>
                        <ShieldBan size={14} /> Bans
                    </button>
                </div>

                <div className="flex-1 flex flex-col min-w-0">
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-line shrink-0">
                        <p className="text-fg font-semibold text-base">
                            {tab === "overview" ? "Server Overview" : tab === "invites" ? "Active Invites" : "Banned Members"}
                        </p>
                        <button type="button" onClick={onClose} className="text-fg-muted hover:text-fg cursor-pointer">
                            <X size={18} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto no-scrollbar p-5 flex flex-col gap-5">
                        {tab === "overview" && isOwner && (
                            <form onSubmit={handleSaveOverview} className="flex flex-col gap-4">
                                <div className="flex items-center gap-4">
                                    {iconUrl ? (
                                        <img src={iconUrl} alt="" className="w-16 h-16 rounded-2xl object-cover border border-line" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-2xl bg-hover flex items-center justify-center text-fg font-bold">
                                            {(server?.name ?? "SV").slice(0, 2).toUpperCase()}
                                        </div>
                                    )}
                                    <div className="flex flex-wrap gap-2">
                                        <input
                                            ref={iconRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/gif"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0]
                                                if (f) setPendingIconFile(f)
                                                e.target.value = ""
                                            }}
                                        />
                                        <button
                                            type="button"
                                            disabled={uploadingIcon}
                                            onClick={() => iconRef.current?.click()}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-xs text-fg cursor-pointer disabled:opacity-50"
                                        >
                                            <Upload size={13} />
                                            {uploadingIcon ? "Uploading..." : "Upload Icon"}
                                        </button>
                                        {server?.icon && (
                                            <button
                                                type="button"
                                                onClick={() => void handleRemoveIcon()}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-field border border-line hover:text-danger text-xs text-fg-2 cursor-pointer"
                                            >
                                                <Trash2 size={13} /> Remove
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-fg-2 text-xs mb-1 block">Server Name</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={name}
                                            maxLength={100}
                                            onChange={(e) => setName(e.target.value)}
                                            className="flex-1 bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                        />
                                        <button
                                            type="submit"
                                            disabled={!name.trim() || name.trim() === server?.name || saving}
                                            className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                                        >
                                            {saving ? "Saving..." : "Save"}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        )}

                        {tab === "invites" && (
                            <div className="flex flex-col gap-2">
                                {loadingList && <p className="text-xs text-fg-muted">Loading invites...</p>}
                                {!loadingList && invites.length === 0 && (
                                    <p className="text-xs text-fg-muted">No active invite codes yet.</p>
                                )}
                                {invites.map((inv) => (
                                    <div key={inv.id} className="flex items-center justify-between gap-2 bg-field border border-line rounded-lg px-3 py-2">
                                        <div className="min-w-0">
                                            <p className="text-xs font-mono text-fg">{inv.code}</p>
                                            <p className="text-[11px] text-fg-muted truncate">
                                                by {inv.creatorUsername} · {inv.uses}{inv.maxUses ? `/${inv.maxUses}` : ""} uses
                                                {inv.expiresAt ? ` · expires ${new Date(inv.expiresAt).toLocaleDateString()}` : ""}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => void copyCode(inv.code)}
                                                className="p-1.5 rounded bg-hover text-fg-2 hover:text-fg cursor-pointer"
                                                title="Copy code"
                                            >
                                                {copiedCode === inv.code ? <Check size={13} /> : <Copy size={13} />}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleRevokeInvite(inv.id)}
                                                className="p-1.5 rounded bg-hover text-fg-2 hover:text-danger cursor-pointer"
                                                title="Revoke invite"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {tab === "bans" && (
                            <div className="flex flex-col gap-2">
                                {loadingList && <p className="text-xs text-fg-muted">Loading bans...</p>}
                                {!loadingList && bans.length === 0 && (
                                    <p className="text-xs text-fg-muted">No banned members.</p>
                                )}
                                {bans.map((b) => (
                                    <div key={b.id} className="flex items-center justify-between gap-2 bg-field border border-line rounded-lg px-3 py-2">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <Avatar src={b.avatar} size="w-7 h-7" />
                                            <div className="min-w-0">
                                                <p className="text-xs font-medium text-fg truncate">{b.username}</p>
                                                {b.reason && <p className="text-[11px] text-fg-muted truncate">{b.reason}</p>}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => void handleUnban(b.userId)}
                                            className="px-2.5 py-1 rounded bg-hover text-xs text-fg hover:text-brand-text cursor-pointer shrink-0"
                                        >
                                            Unban
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
        </>
    )
}
