import { describe, expect, it, afterEach } from 'vitest'
import type { Request } from 'express'
import { isAllowedOrigin } from '../src/utils/cors.js'
import { resolvePublicLivekitUrl } from '../src/utils/livekit.js'

const makeReq = (headers: Record<string, string>, protocol = 'https') =>
    ({
        protocol,
        get: (name: string) => headers[name.toLowerCase()],
    }) as unknown as Request

describe('security helpers', () => {
    const savedInternal = process.env.LIVEKIT_INTERNAL_URL
    const savedProxy = process.env.LIVEKIT_PROXY
    const savedUrl = process.env.LIVEKIT_URL
    const savedCors = process.env.CORS_ORIGINS

    afterEach(() => {
        process.env.LIVEKIT_INTERNAL_URL = savedInternal
        process.env.LIVEKIT_PROXY = savedProxy
        process.env.LIVEKIT_URL = savedUrl
        process.env.CORS_ORIGINS = savedCors
    })

    it('restricts CORS origins to Tauri, dev, and explicit allowlist', () => {
        expect(isAllowedOrigin(undefined)).toBe(true)
        expect(isAllowedOrigin('http://tauri.localhost')).toBe(true)
        expect(isAllowedOrigin('https://tauri.localhost')).toBe(true)
        expect(isAllowedOrigin('tauri://localhost')).toBe(true)
        expect(isAllowedOrigin('https://evil.example.com')).toBe(false)

        process.env.CORS_ORIGINS = 'https://trusted.example.com'
        expect(isAllowedOrigin('https://trusted.example.com')).toBe(true)
    })

    it('rejects malformed Host / X-Forwarded-Host headers when building LiveKit URL', () => {
        process.env.LIVEKIT_INTERNAL_URL = 'http://127.0.0.1:7880'
        process.env.LIVEKIT_URL = 'wss://fallback.livekit.cloud'

        const valid = resolvePublicLivekitUrl(
            makeReq({ 'x-forwarded-proto': 'https', 'x-forwarded-host': 'abc.trycloudflare.com' })
        )
        expect(valid).toBe('wss://abc.trycloudflare.com/livekit')

        const injected = resolvePublicLivekitUrl(
            makeReq({ 'x-forwarded-proto': 'https', 'x-forwarded-host': 'evil.com/path?x=1' })
        )
        expect(injected).toBe('wss://fallback.livekit.cloud')
    })

    it('uses LiveKit Cloud directly when proxy is disabled', () => {
        delete process.env.LIVEKIT_INTERNAL_URL
        delete process.env.LIVEKIT_PROXY
        process.env.LIVEKIT_URL = 'wss://my-project.livekit.cloud'

        expect(resolvePublicLivekitUrl(makeReq({ host: 'abc.trycloudflare.com' }))).toBe(
            'wss://my-project.livekit.cloud'
        )
    })
})
