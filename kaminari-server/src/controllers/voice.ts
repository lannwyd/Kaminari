import type { Response } from 'express'
import { AccessToken } from 'livekit-server-sdk'
import { db } from '../db.js'
import { channels, serverMembers, users } from '../schema.js'
import { eq, and } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getParam } from '../utils/params.js'
import { resolvePublicLivekitUrl } from '../utils/livekit.js'

export const getVoiceToken = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
    const userId = req.userId!

    const url = resolvePublicLivekitUrl(req)
    const apiKey = process.env.LIVEKIT_API_KEY
    const apiSecret = process.env.LIVEKIT_API_SECRET

    if (!url || !apiKey || !apiSecret) {
        res.status(500).json({ message: 'Voice is not set up on the server' })
        return
    }

    try {
        const [channel] = await db.select().from(channels).where(eq(channels.id, channelId))

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        if (channel.type !== 'VOICE') {
            res.status(400).json({ message: 'Not a voice channel' })
            return
        }

        const [member] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))

        if (!member) {
            res.status(403).json({ message: 'You are not a member of this server' })
            return
        }

        const [user] = await db
            .select({ username: users.username })
            .from(users)
            .where(eq(users.id, userId))

        const token = new AccessToken(apiKey, apiSecret, {
            identity: userId,
            name: user?.username ?? 'user',
            ttl: '10m'
        })

        token.addGrant({
            roomJoin: true,
            room: channelId,
            canPublish: true,
            canSubscribe: true
        })

        res.json({ token: await token.toJwt(), url })
    } catch {
        res.status(500).json({ message: 'Failed to create voice token' })
    }
}