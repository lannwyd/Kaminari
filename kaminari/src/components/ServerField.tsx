import { useState } from "react"
import axios from "axios"
import { isValidServerUrl, normalizeServerUrl, setServerUrl } from "../lib/api"

interface ServerFieldProps {
    value: string
    onChange: (value: string) => void
}

/** Small server address input with URL check and health test button. */
export default function ServerField({ value, onChange }: ServerFieldProps) {
    const [status, setStatus] = useState<"idle" | "testing" | "ok" | "fail" | "invalid">("idle")

    const handleTest = async () => {
        const clean = normalizeServerUrl(value)
        onChange(clean)

        if (!isValidServerUrl(clean)) {
            setStatus("invalid")
            return
        }

        setStatus("testing")
        try {
            const res = await axios.get(`${clean}/health`, { timeout: 5000 })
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
            <label className="text-fg-2 text-xs mb-1 block">Server address</label>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={value}
                    onChange={(e) => {
                        onChange(e.target.value)
                        setStatus("idle")
                    }}
                    className="flex-1 bg-field border border-line text-fg placeholder:text-fg-muted text-sm rounded px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    placeholder="http://localhost:3000"
                    required
                />
                <button
                    type="button"
                    onClick={handleTest}
                    disabled={status === "testing"}
                    className="px-3 py-2 bg-hover hover:bg-line text-fg text-xs font-medium rounded transition disabled:opacity-50 shrink-0"
                >
                    {status === "testing" ? "Testing..." : "Test"}
                </button>
            </div>
            {status === "ok" && <p className="text-online text-xs mt-1">Connected</p>}
            {status === "fail" && <p className="text-danger text-xs mt-1">Cannot reach the server</p>}
            {status === "invalid" && (
                <p className="text-danger text-xs mt-1">Address must start with http:// or https://</p>
            )}
        </div>
    )
}
