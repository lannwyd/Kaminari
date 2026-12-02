import { create } from "zustand"

export type ThemePreference = "system" | "dark" | "light"
export type ResolvedTheme = "dark" | "light"

const THEME_KEY = "theme"

const isThemePreference = (value: unknown): value is ThemePreference =>
    value === "system" || value === "dark" || value === "light"

const getStoredTheme = (): ThemePreference => {
    try {
        const saved = localStorage.getItem(THEME_KEY)
        return isThemePreference(saved) ? saved : "system"
    } catch {
        return "system"
    }
}

export const resolveTheme = (theme: ThemePreference): ResolvedTheme => {
    if (theme === "dark" || theme === "light") return theme
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    }
    return "dark"
}

const applyTheme = (theme: ThemePreference): ResolvedTheme => {
    const resolved = resolveTheme(theme)
    if (typeof document !== "undefined") {
        document.documentElement.dataset.theme = resolved
    }
    return resolved
}

interface ThemeState {
    theme: ThemePreference
    resolvedTheme: ResolvedTheme
    setTheme: (theme: ThemePreference) => void
}

const initialTheme = getStoredTheme()
const initialResolved = applyTheme(initialTheme)

export const useTheme = create<ThemeState>((set) => ({
    theme: initialTheme,
    resolvedTheme: initialResolved,
    setTheme: (theme) => {
        try {
            localStorage.setItem(THEME_KEY, theme)
        } catch {
            // Ignore storage write failures in restricted contexts
        }
        set({ theme, resolvedTheme: applyTheme(theme) })
    },
}))

let initialized = false

/** Subscribe to OS color-scheme changes while theme preference is "system". */
export const initTheme = () => {
    if (initialized || typeof window === "undefined") return
    initialized = true

    applyTheme(useTheme.getState().theme)

    if (typeof window.matchMedia === "function") {
        const media = window.matchMedia("(prefers-color-scheme: dark)")
        const onSystemChange = () => {
            if (useTheme.getState().theme === "system") {
                useTheme.setState({ resolvedTheme: applyTheme("system") })
            }
        }
        media.addEventListener("change", onSystemChange)
    }

    window.addEventListener("storage", (e) => {
        if (e.key !== THEME_KEY) return
        const next = isThemePreference(e.newValue) ? e.newValue : "system"
        useTheme.setState({ theme: next, resolvedTheme: applyTheme(next) })
    })
}
