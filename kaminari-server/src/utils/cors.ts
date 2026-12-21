const DEFAULT_ALLOWED_ORIGINS = new Set([
    'http://tauri.localhost',
    'https://tauri.localhost',
    'tauri://localhost',
    'http://localhost:1420',
    'http://localhost:1422',
    'http://127.0.0.1:1420',
    'http://127.0.0.1:1422',
])

const getExtraAllowedOrigins = (): string[] =>
    (process.env.CORS_ORIGINS ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

/** Return true if a browser Origin header is permitted to call the API or Socket.IO server. */
export function isAllowedOrigin(origin?: string): boolean {
    if (!origin) return true
    if (DEFAULT_ALLOWED_ORIGINS.has(origin)) return true
    return getExtraAllowedOrigins().includes(origin)
}

export const corsOriginHandler = (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
) => {
    if (isAllowedOrigin(origin)) {
        callback(null, true)
        return
    }
    callback(new Error('Origin not allowed by CORS'))
}
