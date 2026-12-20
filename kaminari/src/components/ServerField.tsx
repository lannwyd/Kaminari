import { useState } from "react"
import axios from "axios"
import { getRecentServerUrls, isValidServerUrl, normalizeServerUrl, setServerUrl } from "../lib/api"

interface ServerFieldProps {
    value: string
    onChange: (value: string) => void
}

/** Small server address input with URL check, recent hosts quick-pick, and health test button. */
export default function ServerField({ value, onChange }: ServerFieldProps) {
    const [status, setStatus] = useState<"idle" | "testing" | "ok" | "fail" | "invalid">("idle")
    const recent = getRecentServerUrls().filter((u) => u !== normalizeServerUrl(value))

    const handleTest = async () => {
        const clean = normalizeServerUrl(value)
        onChange(clean)

        if (!isValidServerUrl(clean)) {
            setStatus("invalid")
            return
        }

        setStatus("testing")
        try {
            const res = await axios.get(`${clean}/health`, { timeout: 10000 })
            if (res.data?.ok) {
                setServerUrl(clean)
                setStatus("ok")
            } else {
                setStatus("fail")
            }
        } catch {
            setStatus("fail")
        }
    }

    return (
        <div>
            <label className="text-fg-2 text-xs font-medium mb-1.5 block">Host Server Address</label>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={value}
                    onChange={(e) => {
                        onChange(e.target.value)
                        setStatus("idle")
                    }}
                    className="flex-1 bg-field border border-line text-fg placeholder:text-fg-muted font-mono text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    placeholder="https://....trycloudflare.com"
                    required
                />
                <button
                    type="button"
                    onClick={handleTest}
                    disabled={status === "testing"}
                    className="px-3 py-2 bg-field border border-line hover:bg-hover text-fg text-xs font-medium rounded-lg transition disabled:opacity-50 shrink-0 cursor-pointer"
                >
                    {status === "testing" ? "Checking..." : "Test"}
                </button>
            </div>
            {recent.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                    {recent.map((u) => (
                        <button
                            key={u}
                            type="button"
                            onClick={() => {
                                onChange(u)
                                setStatus("idle")
                            }}
                            className="font-mono text-[11px] bg-field border border-line hover:bg-hover text-fg-2 hover:text-fg px-2 py-0.5 rounded-md max-w-[200px] truncate cursor-pointer transition"
                            title={u}
                        >
                            {u.replace(/^https?:\/\//i, "")}
                        </button>
                    ))}
                </div>
            )}
            {status === "ok" && <p className="text-online text-xs mt-1.5">Connected</p>}
            {status === "fail" && <p className="text-danger text-xs mt-1.5">Cannot reach the server</p>}
            {status === "invalid" && (
                <p className="text-danger text-xs mt-1.5">Address must start with http:// or https://</p>
            )}
        </div>
    )
}
