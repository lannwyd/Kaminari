import fs from 'node:fs'

function readAppVersion(): string {
    try {
        const raw = fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
        const parsed = JSON.parse(raw) as { version?: unknown }
        if (typeof parsed.version === 'string' && parsed.version.trim()) {
            return parsed.version.trim()
        }
    } catch {
        // Fallback when package.json cannot be read
    }
    return '0.0.0'
}

export const APP_VERSION = readAppVersion()
