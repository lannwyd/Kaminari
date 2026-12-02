import axios from 'axios'
import { useAuth } from '../store/useAuth'

const SERVER_URL_KEY = 'serverUrl'
const FALLBACK_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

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
    return /^https?:\/\/.+/i.test(normalizeServerUrl(url))
}

/** Read the saved server URL, falling back to VITE_API_URL or localhost:3000. */
export function getServerUrl(): string {
    const saved = localStorage.getItem(SERVER_URL_KEY)
    if (saved && isValidServerUrl(saved)) {
        return normalizeServerUrl(saved)
    }
    return normalizeServerUrl(FALLBACK_URL)
}

/** Save a new server URL, log out and notify listeners if it changed. */
export function setServerUrl(url: string): void {
    const clean = normalizeServerUrl(url)
    if (!isValidServerUrl(clean)) return

    const prev = getServerUrl()
    localStorage.setItem(SERVER_URL_KEY, clean)

    if (clean !== prev) {
        if (useAuth.getState().token) {
            useAuth.getState().logout()
        }
        urlListeners.forEach((fn) => fn())
    }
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
