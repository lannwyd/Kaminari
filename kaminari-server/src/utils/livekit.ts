import { RoomServiceClient } from 'livekit-server-sdk'
import type { Request } from 'express'
import { db } from '../db.js'
import { channels } from '../schema.js'
import { and, eq } from 'drizzle-orm'

const toHttpUrl = (url: string) =>
    url.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://')

/** Return the internal HTTP URL for LiveKit server-side API calls, or null if unconfigured. */
export function getLivekitInternalUrl(): string | null {
    const internal = process.env.LIVEKIT_INTERNAL_URL?.trim()
    if (internal) return toHttpUrl(internal).replace(/\/+$/, '')

    const url = process.env.LIVEKIT_URL?.trim()
    if (!url) return null
    return toHttpUrl(url).replace(/\/+$/, '')
}

/** Return true when LiveKit signaling is proxied through Express under /livekit. */
export function isLivekitProxyEnabled(): boolean {
    return Boolean(process.env.LIVEKIT_INTERNAL_URL?.trim() || process.env.LIVEKIT_PROXY === 'true')
}

const SAFE_HOST_RE = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/

/** Build the public WebSocket URL returned to voice clients for a request. */
export function resolvePublicLivekitUrl(req: Request): string | null {
    if (isLivekitProxyEnabled()) {
        const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
        const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : req.protocol
        const wsProto = proto === 'https' ? 'wss' : 'ws'
        const host = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host')?.trim()
        if (host && SAFE_HOST_RE.test(host)) return `${wsProto}://${host}/livekit`
    }
    const direct = process.env.LIVEKIT_URL?.trim()
    return direct || null
}

/** Build a LiveKit RoomServiceClient using https/http, or null if not configured. */
export function getRoomService(): RoomServiceClient | null {
    const httpUrl = getLivekitInternalUrl()
    const key = process.env.LIVEKIT_API_KEY
    const secret = process.env.LIVEKIT_API_SECRET
    if (!httpUrl || !key || !secret) return null

    return new RoomServiceClient(httpUrl, key, secret)
}

/** Delete a LiveKit room by channel id, ignoring missing rooms. */
export async function deleteVoiceRoom(channelId: string): Promise<void> {
    const svc = getRoomService()
    if (!svc) return
    try {
        await svc.deleteRoom(channelId)
    } catch {
        // Room may not exist if nobody is in voice
    }
}

/** Delete multiple LiveKit rooms, ignoring missing rooms. */
export async function deleteVoiceRooms(channelIds: string[]): Promise<void> {
    if (channelIds.length === 0) return
    await Promise.all(channelIds.map((id) => deleteVoiceRoom(id)))
}

/** Remove a user from every voice channel room in a server, ignoring not-found errors. */
export async function removeUserFromServerVoice(serverId: string, userId: string): Promise<void> {
    const svc = getRoomService()
    if (!svc) return

    try {
        const voiceChannels = await db
            .select({ id: channels.id })
            .from(channels)
            .where(and(eq(channels.serverId, serverId), eq(channels.type, 'VOICE')))

        await Promise.all(
            voiceChannels.map((c) => svc.removeParticipant(c.id, userId).catch(() => {}))
        )
    } catch {
        // Ignore lookup/cleanup failures
    }
}
