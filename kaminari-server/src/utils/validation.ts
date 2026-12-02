const USERNAME_RE = /^[a-zA-Z0-9_.-]+$/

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

/** Validate a password (6 to 72 chars so bcrypt never truncates). Returns an error message or null. */
export function validatePassword(raw: unknown): string | null {
    if (typeof raw !== 'string' || raw.length < 6 || raw.length > 72) {
        return 'Password must be 6 to 72 characters'
    }
    return null
}
