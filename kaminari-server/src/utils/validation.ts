const USERNAME_RE = /^[a-zA-Z0-9_.-]+$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Validate a username (3 to 32 chars, letters, numbers, _ . -). Returns an error message or null. */
export function validateUsername(raw: unknown): string | null {
    if (typeof raw !== 'string') return 'Username is required'
    const name = raw.trim()
    if (name.length < 3 || name.length > 32) {
        return 'Username must be 3 to 32 characters'
    }
    if (!USERNAME_RE.test(name)) {
        return 'Username can only use letters, numbers, _ . -'
    }
    return null
}

/** Validate an email address format and length. Returns an error message or null. */
export function validateEmail(raw: unknown): string | null {
    if (typeof raw !== 'string') return 'Email is required'
    const email = raw.trim()
    if (!email) return 'Email is required'
    if (email.length > 254 || !EMAIL_RE.test(email)) {
        return 'Please enter a valid email address'
    }
    return null
}

/** Validate a password (6 to 72 chars so bcrypt never truncates). Returns an error message or null. */
export function validatePassword(raw: unknown): string | null {
    if (typeof raw !== 'string' || raw.length < 6 || raw.length > 72) {
        return 'Password must be 6 to 72 characters'
    }
    return null
}

/** Validate an optional image/media URL or local /uploads path. Returns an error message or null. */
export function validateSafeUrl(raw: unknown, maxLen = 2048): string | null {
    if (raw === null || raw === undefined || raw === '') return null
    if (typeof raw !== 'string') return 'Invalid URL'
    const trimmed = raw.trim()
    if (trimmed.length > maxLen) return `URL is too long (max ${maxLen})`
    if (trimmed.startsWith('/uploads/')) return null
    try {
        const parsed = new URL(trimmed)
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return 'URL must start with http:// or https://'
        }
        return null
    } catch {
        return 'Invalid URL'
    }
}
