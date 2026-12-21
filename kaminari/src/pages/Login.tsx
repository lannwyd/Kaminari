import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { api, getServerUrl, isValidServerUrl, normalizeServerUrl, setServerUrl } from "../lib/api"
import { useAuth } from "../store/useAuth"
import ServerField from "../components/ServerField"
import { APP_VERSION } from "../lib/version"

export default function Login() {
    const navigate = useNavigate()
    const [serverUrl, setServerUrlLocal] = useState(getServerUrl)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const setAuth = useAuth((s) => s.setAuth)

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (loading) return
        setError("")

        const cleanUrl = normalizeServerUrl(serverUrl)
        setServerUrlLocal(cleanUrl)
        if (!isValidServerUrl(cleanUrl)) {
            setError("Server address must start with http:// or https://")
            return
        }
        setServerUrl(cleanUrl)

        setLoading(true)
        try {
            const { data } = await api.post("/auth/login", { email, password })
            setAuth(data.user, data.token)
            navigate("/app")
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Cannot reach the host server")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-base flex flex-col items-center justify-center p-6">
            <div className="w-full max-w-[390px] flex flex-col gap-5">
                <div className="flex items-center justify-center gap-2.5">
                    <img src="/logo/kaminarilogocropped.png" alt="Kaminari" className="h-8 w-8 rounded-lg object-cover" />
                    <span className="text-lg font-bold tracking-tight text-fg">Kaminari</span>
                    <span className="text-[11px] font-mono text-fg-muted bg-surface border border-line rounded-md px-1.5 py-0.5">
                        v{APP_VERSION}
                    </span>
                </div>

                <div className="bg-surface border border-line rounded-xl p-6 shadow-2xl">
                    <div className="mb-5">
                        <h1 className="text-lg font-bold tracking-tight text-fg">Sign in</h1>
                        <p className="text-xs text-fg-2 mt-0.5">Connect to tonight&apos;s host server</p>
                    </div>

                    {error && (
                        <div className="mb-4 px-3 py-2 rounded-lg bg-danger/10 border border-danger/40 text-danger text-xs">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="flex flex-col gap-3.5">
                        <ServerField value={serverUrl} onChange={setServerUrlLocal} />

                        <div className="pt-1 border-t border-line/70">
                            <label className="text-fg-2 text-xs font-medium mb-1.5 block">Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-field border border-line text-fg placeholder:text-fg-muted text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                placeholder="you@example.com"
                                required
                            />
                        </div>

                        <div>
                            <label className="text-fg-2 text-xs font-medium mb-1.5 block">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-field border border-line text-fg placeholder:text-fg-muted text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="mt-1 bg-brand hover:bg-brand-hover text-white text-sm font-semibold py-2.5 rounded-lg transition cursor-pointer disabled:opacity-50"
                        >
                            {loading ? "Signing in..." : "Sign in"}
                        </button>
                    </form>
                </div>

                <p className="text-fg-muted text-xs text-center">
                    Need an account?{" "}
                    <Link to="/register" className="text-brand-text hover:underline font-medium">
                        Create one
                    </Link>
                </p>
            </div>
        </div>
    )
}
