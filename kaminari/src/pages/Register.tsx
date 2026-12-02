import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { api, getServerUrl, isValidServerUrl, normalizeServerUrl, setServerUrl } from "../lib/api"
import { useAuth } from "../store/useAuth"
import ServerField from "../components/ServerField"


export default function Register() {
    const navigate = useNavigate()
    const [serverUrl, setServerUrlLocal] = useState(getServerUrl)
    const [username, setUsername] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [error, setError] = useState("")
    const setAuth = useAuth((s) => s.setAuth)

    
    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault()
        setError("")

        const cleanUrl = normalizeServerUrl(serverUrl)
        setServerUrlLocal(cleanUrl)
        if (!isValidServerUrl(cleanUrl)) {
            setError("Server address must start with http:// or https://")
            return
        }
        setServerUrl(cleanUrl)

        if (password !== confirmPassword) {
            setError("Passwords do not match")
            return
        }

        try {
            const { data } = await api.post("/auth/register", { username, email, password })
            setAuth(data.user, data.token)
            navigate("/app")
        } catch (err: any) {
            setError(err.response?.data?.message ?? "Cannot reach the server")
        }
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-base">
            <div className="absolute top-5 left-5 flex flex-row gap-2 w-fit h-fit items-center">
                <img src="/logo/kaminarilogocropped.png" alt="logo" className="h-10" />
                <p className="text-2xl text-fg font-black">Kaminari</p>
            </div>
            <div className="bg-surface border border-line p-8 rounded-lg w-full max-w-md">
                <h1 className="text-fg text-2xl font-bold mb-2">Create an account</h1>
                <p className="text-fg-2 mb-6">Join Kaminari today</p>

                {error && <p className="text-danger mb-4">{error}</p>}

                <form onSubmit={handleRegister} className="flex flex-col gap-4">
                    <ServerField value={serverUrl} onChange={setServerUrlLocal} />

                    <div>
                        <label className="text-fg-2 text-sm mb-1 block">Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-field border border-line text-fg placeholder:text-fg-muted rounded px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                            placeholder="username"
                            required
                        />
                    </div>

                    <div>
                        <label className="text-fg-2 text-sm mb-1 block">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-field border border-line text-fg placeholder:text-fg-muted rounded px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                            placeholder="you@example.com"
                            required
                        />
                    </div>

                    <div>
                        <label className="text-fg-2 text-sm mb-1 block">Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-field border border-line text-fg placeholder:text-fg-muted rounded px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <div>
                        <label className="text-fg-2 text-sm mb-1 block">Confirm Password</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full bg-field border border-line text-fg placeholder:text-fg-muted rounded px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="bg-brand hover:bg-brand-hover text-white font-semibold py-2 rounded transition"
                    >
                        Register
                    </button>
                </form>

                <p className="text-fg-2 text-sm mt-4">
                    Already have an account?{" "}
                    <Link to="/login" className="text-brand-text hover:underline">
                        Login
                    </Link>
                </p>
            </div>
        </div>
    )
}