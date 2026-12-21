import { useState } from "react"
import { ArrowRight, Loader2, LogOut, RefreshCw, ServerOff } from "lucide-react"
import { useAuth } from "../store/useAuth"
import { useConnection } from "../store/useConnection"
import { useToast } from "../store/useToast"
import {
    getRecentServerUrls,
    getServerUrl,
    isValidServerUrl,
    normalizeServerUrl,
    switchHostUrl,
} from "../lib/api"
import Avatar from "./Avatar"
import { APP_VERSION } from "../lib/version"

/**
 * Full-workspace reloading & host-handoff screen displayed inside /app whenever
 * no host server is reachable or the active host changed mid-session.
 * Preserves the user's authentication state and active channel/DM context underneath.
 */
export default function HostWaitScreen() {
    const me = useAuth((s) => s.user)
    const logout = useAuth((s) => s.logout)
    const { phase, checking, hostUrl, requestRetry } = useConnection()
    const toast = useToast()

    const currentHost = hostUrl || getServerUrl()
    const recent = getRecentServerUrls().filter((u) => u !== currentHost)

    const [nextUrl, setNextUrl] = useState("")
    const [switching, setSwitching] = useState(false)
    const [switchError, setSwitchError] = useState("")

    if (phase === "connected") return null

    const handleSwitch = async (target?: string) => {
        const clean = normalizeServerUrl(target ?? nextUrl)
        setSwitchError("")
        if (!isValidServerUrl(clean)) {
            setSwitchError("Enter a valid http:// or https:// host link")
            return
        }
        setSwitching(true)
        try {
            const outcome = await switchHostUrl(clean)
            setNextUrl("")
            if (outcome === "kept") {
                toast.success("Connected to new host")
            } else {
                toast.info("Switched host — please sign in")
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? (err instanceof Error ? err.message : null)
            setSwitchError(msg || "That host server isn't reachable yet")
        } finally {
            setSwitching(false)
        }
    }

    const isInitialConnecting = phase === "connecting"

    return (
        <div className="fixed inset-0 z-40 bg-base/95 backdrop-blur-md flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-[420px] flex flex-col gap-5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <img src="/logo/kaminarilogocropped.png" alt="Kaminari" className="h-7 w-7 rounded-lg object-cover" />
                        <span className="text-sm font-bold tracking-tight text-fg">Kaminari</span>
                        <span className="text-[11px] font-mono text-fg-muted bg-surface border border-line rounded-md px-1.5 py-0.5">
                            v{APP_VERSION}
                        </span>
                    </div>

                    {me && (
                        <div className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-full bg-surface border border-line">
                            <Avatar src={me.avatar} size="w-5 h-5" />
                            <span className="text-xs font-medium text-fg-2 max-w-[140px] truncate">
                                {me.username}
                            </span>
                        </div>
                    )}
                </div>

                <div className="bg-surface border border-line rounded-xl p-6 flex flex-col gap-5 shadow-2xl">
                    {isInitialConnecting ? (
                        <div className="flex flex-col items-center text-center py-4 gap-3">
                            <div className="w-11 h-11 rounded-xl bg-brand-soft border border-brand/30 flex items-center justify-center text-brand-text">
                                <Loader2 size={20} className="animate-spin" />
                            </div>
                            <div>
                                <h2 className="text-base font-semibold tracking-tight text-fg">
                                    Connecting to host
                                </h2>
                                <p className="text-xs text-fg-2 mt-1">
                                    Checking server availability while keeping your session active...
                                </p>
                            </div>
                            <code className="text-[11px] font-mono text-fg-muted bg-field border border-line px-2.5 py-1 rounded-md max-w-full truncate">
                                {currentHost.replace(/^https?:\/\//i, "")}
                            </code>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-field border border-line flex items-center justify-center text-fg-2 shrink-0">
                                    <ServerOff size={18} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-base font-semibold tracking-tight text-fg">
                                        Waiting for host server
                                    </h2>
                                    <p className="text-xs text-fg-2 mt-1 leading-relaxed">
                                        No server is running on{" "}
                                        <span className="font-mono text-fg">{currentHost.replace(/^https?:\/\//i, "")}</span>.
                                        You&apos;re still signed in — retry or paste tonight&apos;s active host link.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={requestRetry}
                                disabled={checking || switching}
                                className="w-full py-2.5 px-3.5 rounded-lg bg-field hover:bg-hover border border-line text-fg text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                            >
                                <RefreshCw size={14} className={checking ? "animate-spin" : ""} />
                                {checking ? "Checking host..." : "Retry Connection"}
                            </button>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault()
                                    void handleSwitch()
                                }}
                                className="pt-4 border-t border-line flex flex-col gap-2.5"
                            >
                                <label className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                                    Switch host without logging out
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={nextUrl}
                                        onChange={(e) => {
                                            setNextUrl(e.target.value)
                                            setSwitchError("")
                                        }}
                                        placeholder="https://....trycloudflare.com"
                                        className="flex-1 bg-field border border-line text-fg placeholder:text-fg-muted font-mono text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    />
                                    <button
                                        type="submit"
                                        disabled={switching || !nextUrl.trim()}
                                        className="px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
                                    >
                                        {switching ? "..." : "Connect"}
                                        {!switching && <ArrowRight size={13} />}
                                    </button>
                                </div>
                                {switchError && <p className="text-xs text-danger">{switchError}</p>}
                            </form>

                            {recent.length > 0 && (
                                <div className="flex flex-col gap-1.5">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                                        Recent hosts
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {recent.map((u) => (
                                            <button
                                                key={u}
                                                type="button"
                                                disabled={switching}
                                                onClick={() => void handleSwitch(u)}
                                                className="font-mono text-[11px] bg-field hover:bg-hover border border-line text-fg-2 hover:text-fg px-2.5 py-1 rounded-md max-w-[200px] truncate cursor-pointer transition disabled:opacity-50"
                                                title={u}
                                            >
                                                {u.replace(/^https?:\/\//i, "")}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="flex items-center justify-between px-1 text-[11px] text-fg-muted">
                    <span>
                        {isInitialConnecting ? "Establishing socket..." : "Auto-checking every 5s"}
                    </span>
                    <button
                        type="button"
                        onClick={logout}
                        className="inline-flex items-center gap-1.5 text-fg-muted hover:text-danger transition cursor-pointer"
                    >
                        <LogOut size={12} />
                        Sign out
                    </button>
                </div>
            </div>
        </div>
    )
}
