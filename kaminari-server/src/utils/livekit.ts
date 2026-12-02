import { RoomServiceClient } from 'livekit-server-sdk'
import { db } from '../db.js'
import { channels } from '../schema.js'
import { and, eq } from 'drizzle-orm'

/** Build a LiveKit RoomServiceClient using https/http, or null if not configured. */
export function getRoomService(): RoomServiceClient | null {
    const url = process.env.LIVEKIT_URL
    const key = process.env.LIVEKIT_API_KEY
    const secret = process.env.LIVEKIT_API_SECRET
    if (!url || !key || !secret) return null

    const httpUrl = url.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://')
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
