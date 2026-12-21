import axios from 'axios'
import { useAuth } from '../store/useAuth'

const SERVER_URL_KEY = 'serverUrl'
const RECENT_SERVERS_KEY = 'recentServerUrls'
const FALLBACK_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const MAX_RECENT = 5

type UrlListener = () => void
const urlListeners = new Set<UrlListener>()

/** Subscribe to server URL changes. */
export function onServerUrlChange(fn: UrlListener): () => void {
    urlListeners.add(fn)
    return () => urlListeners.delete(fn)
}

/** Remove whitespace and trailing slashes from a server URL. */
export function normalizeServerUrl(url: string): string {
    return url.trim().replace(/\/+$/, '')
}

/** Check that a server URL starts with http:// or https://. */
export function isValidServerUrl(url: string): boolean {
    try {
        const parsed = new URL(normalizeServerUrl(url))
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
        return false
    }
}

/** Return true if a URL targets the local loopback interface. */
export function isLocalhostServerUrl(url: string): boolean {
    try {
        const host = new URL(normalizeServerUrl(url)).hostname
        return host === 'localhost' || host === '127.0.0.1' || host === '::1'
    } catch {
        return false
    }
}

/** Check that a server URL uses https:// (or http:// on localhost). */
export function isSecureServerUrl(url: string): boolean {
    try {
        const parsed = new URL(normalizeServerUrl(url))
        if (parsed.protocol === 'https:') return true
        return parsed.protocol === 'http:' && isLocalhostServerUrl(url)
    } catch {
        return false
    }
}

/** Read the saved server URL, falling back to VITE_API_URL or localhost:3000. */
export function getServerUrl(): string {
    const saved = localStorage.getItem(SERVER_URL_KEY)
    if (saved && isValidServerUrl(saved)) {
        return normalizeServerUrl(saved)
    }
    return normalizeServerUrl(FALLBACK_URL)
}

/** Read recently used server URLs from local storage. */
export function getRecentServerUrls(): string[] {
    try {
        const raw = JSON.parse(localStorage.getItem(RECENT_SERVERS_KEY) ?? '[]')
        if (!Array.isArray(raw)) return []
        return raw.filter((u): u is string => typeof u === 'string' && isValidServerUrl(u))
    } catch {
        return []
    }
}

const recordRecentServerUrl = (cleanUrl: string) => {
    const next = [cleanUrl, ...getRecentServerUrls().filter((u) => u !== cleanUrl)].slice(0, MAX_RECENT)
    try {
        localStorage.setItem(RECENT_SERVERS_KEY, JSON.stringify(next))
    } catch {
        // Ignore storage quota errors
    }
}

/** Check whether an error came from an unreachable/offline host rather than an HTTP response. */
export function isNetworkError(err: unknown): boolean {
    if (!err || typeof err !== 'object') return false
    const e = err as { response?: unknown; code?: string }
    return !e.response || e.code === 'ERR_NETWORK' || e.code === 'ECONNABORTED'
}

/** Resolve a relative server asset path (e.g. /uploads/...) against the active server URL. */
export function resolveAssetUrl(url?: string | null): string | undefined {
    if (!url) return undefined
    if (url.startsWith('/')) return `${getServerUrl()}${url}`
    return url
}

/** Save a new server URL, log out and notify listeners if it changed. */
export function setServerUrl(url: string): void {
    const clean = normalizeServerUrl(url)
    if (!isValidServerUrl(clean)) return

    const prev = getServerUrl()
    localStorage.setItem(SERVER_URL_KEY, clean)
    recordRecentServerUrl(clean)

    if (clean !== prev) {
        if (useAuth.getState().token) {
            useAuth.getState().logout()
        }
        urlListeners.forEach((fn) => fn())
    }
}

export interface SwitchHostOptions {
    /** Called before sending the active session token to a previously unseen host. */
    confirmSendToken?: (targetUrl: string) => boolean | Promise<boolean>
}

/**
 * Switch to a new host URL while preserving the active login session if both hosts
 * share the same database and JWT secret. Checks /health unauthenticated first and
 * asks for confirmation before forwarding the bearer token to a new host.
 */
export async function switchHostUrl(
    url: string,
    options?: SwitchHostOptions
): Promise<'kept' | 'logged_out'> {
    const clean = normalizeServerUrl(url)
    if (!isValidServerUrl(clean)) {
        throw new Error('Address must start with http:// or https://')
    }
    if (!isSecureServerUrl(clean)) {
        throw new Error('Remote host addresses must use https:// to protect your session token.')
    }

    const prev = getServerUrl()
    const token = useAuth.getState().token

    if (clean === prev) {
        recordRecentServerUrl(clean)
        return token ? 'kept' : 'logged_out'
    }

    if (!token) {
        setServerUrl(clean)
        return 'logged_out'
    }

    // Check host reachability without sending credentials first.
    const health = await axios.get(`${clean}/health`, { timeout: 10_000 })
    if (!health.data?.ok) {
        throw new Error('That address did not respond as a Kaminari host.')
    }

    const isKnownHost = getRecentServerUrls().includes(clean)
    let allowedToSendToken = isKnownHost
    if (!isKnownHost) {
        const confirmFn =
            options?.confirmSendToken ??
            ((target: string) =>
                typeof window !== 'undefined' && typeof window.confirm === 'function'
                    ? window.confirm(
                          `Keep your current session on this new host?\n\n${target}\n\nClick OK only if you trust this host with your login token. Click Cancel to switch and sign in fresh.`
                      )
                    : false)
        allowedToSendToken = await confirmFn(clean)
    }

    let tokenValidOnNewHost = false
    if (allowedToSendToken) {
        try {
            const res = await axios.get(`${clean}/api/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
                timeout: 10_000,
            })
            if (res.data?.id) {
                useAuth.getState().updateUser(res.data)
                tokenValidOnNewHost = true
            }
        } catch (err: any) {
            const status = err?.response?.status
            if (status !== 401 && status !== 404) {
                throw err
            }
        }
    }

    localStorage.setItem(SERVER_URL_KEY, clean)
    recordRecentServerUrl(clean)

    if (!tokenValidOnNewHost) {
        useAuth.getState().logout()
    }

    urlListeners.forEach((fn) => fn())
    return tokenValidOnNewHost ? 'kept' : 'logged_out'
}

export const api = axios.create()

api.interceptors.request.use((config) => {
    config.baseURL = `${getServerUrl()}/api`
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url ?? ''
        const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register')

        if (error.response?.status === 401 && !isAuthRoute) {
            useAuth.getState().logout()
        }

        return Promise.reject(error)
    }
)
