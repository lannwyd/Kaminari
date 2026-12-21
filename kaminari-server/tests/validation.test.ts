import { describe, expect, it } from 'vitest'
import {
    validateUsername,
    validateEmail,
    validatePassword,
    validateSafeUrl,
} from '../src/utils/validation.js'
import { detectImageType } from '../src/utils/storage.js'
import { APP_VERSION } from '../src/utils/version.js'
import fs from 'node:fs'

describe('validation helpers', () => {
    it('validates usernames', () => {
        expect(validateUsername('alice_01')).toBeNull()
        expect(validateUsername('ab')).toContain('3 to 32')
        expect(validateUsername('bad name!')).toContain('only use')
    })

    it('validates emails', () => {
        expect(validateEmail('friend@example.com')).toBeNull()
        expect(validateEmail('not-an-email')).toContain('valid email')
        expect(validateEmail('')).toBe('Email is required')
    })

    it("validates password bounds for bcrypt", () => {
        expect(validatePassword('secret12')).toBeNull()
        expect(validatePassword('1234567')).toContain('8 to 72')
        expect(validatePassword('a'.repeat(73))).toContain('8 to 72')
    })

    it('validates safe URLs and /uploads paths', () => {
        expect(validateSafeUrl('https://res.cloudinary.com/demo/image/upload/sample.jpg')).toBeNull()
        expect(validateSafeUrl('http://localhost:3000/uploads/avatar/123.png')).toBeNull()
        expect(validateSafeUrl('/uploads/avatar/123.png')).toBeNull()
        expect(validateSafeUrl('')).toBeNull()
        expect(validateSafeUrl('http://example.com/insecure.png')).toContain('https://')
        expect(validateSafeUrl('javascript:alert(1)')).toContain('https://')
    })
})

describe('detectImageType', () => {
    it('recognizes PNG, JPEG, GIF, and WebP signatures', () => {
        const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
        const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
        const gif = Buffer.from('GIF89a000000', 'ascii')
        const webp = Buffer.from('RIFF0000WEBP', 'ascii')

        expect(detectImageType(png)?.ext).toBe('png')
        expect(detectImageType(jpg)?.ext).toBe('jpg')
        expect(detectImageType(gif)?.ext).toBe('gif')
        expect(detectImageType(webp)?.ext).toBe('webp')
    })

    it('rejects non-image payloads', () => {
        expect(detectImageType(Buffer.from('<html><script>alert(1)</script></html>'))).toBeNull()
    })
})

describe('APP_VERSION', () => {
    it('matches kaminari-server/package.json version', () => {
        const pkg = JSON.parse(
            fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')
        ) as { version: string }
        expect(APP_VERSION).toBe(pkg.version)
        expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+/)
    })
})
