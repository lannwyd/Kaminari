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

/**
 * Switch to a new host URL while preserving the active login session if both hosts
 * share the same database and JWT secret. Falls back to logout if the token is rejected.
 */
export async function switchHostUrl(url: string): Promise<'kept' | 'logged_out'> {
    const clean = normalizeServerUrl(url)
    if (!isValidServerUrl(clean)) {
        throw new Error('Address must start with http:// or https://')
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

    let tokenValidOnNewHost = false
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
