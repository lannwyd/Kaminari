import type { Response } from 'express'
import { db } from '../db.js'
import { channels, serverMembers } from '../schema.js'
import { eq, and, asc, sql } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO, clearVoiceChannel } from '../socket.js'
import { getParam } from '../utils/params.js'
import { deleteVoiceRoom } from '../utils/livekit.js'

const MAX_NAME_LENGTH = 100

const cleanChannelName = (name: string, type: 'TEXT' | 'VOICE') =>
    type === 'TEXT'
        ? name.trim().toLowerCase().replace(/\s+/g, '-')
        : name.trim()

export const getServerChannels = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const userId = req.userId!

    try {
        const membership = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (membership.length === 0) {
            res.status(403).json({ message: 'You are not a member of this server' })
            return
        }

        const serverChannels = await db
            .select()
            .from(channels)
            .where(eq(channels.serverId, serverId))
            .orderBy(asc(channels.position), asc(channels.createdAt))

        res.json(serverChannels)
    } catch {
        res.status(500).json({ message: 'Failed to fetch channels' })
    }
}

export const getChannel = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
    const userId = req.userId!

    try {
        const [channel] = await db
            .select()
            .from(channels)
            .where(eq(channels.id, channelId))

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        const membership = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))

        if (membership.length === 0) {
            res.status(403).json({ message: 'You are not a member of this server' })
            return
        }

        res.json(channel)
    } catch {
        res.status(500).json({ message: 'Failed to fetch channel' })
    }
}

export const createChannel = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const { name, type } = req.body
    const userId = req.userId!

    if (!name?.trim()) {
        res.status(400).json({ message: 'Channel name is required' })
        return
    }

    if (type && !['TEXT', 'VOICE'].includes(type)) {
        res.status(400).json({ message: 'Invalid channel type' })
        return
    }

    const channelType: 'TEXT' | 'VOICE' = type || 'TEXT'
    const cleanName = cleanChannelName(name, channelType)

    if (cleanName.length > MAX_NAME_LENGTH) {
        res.status(400).json({ message: `Name is too long (max ${MAX_NAME_LENGTH})` })
        return
    }

    try {
        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can create channels' })
            return
        }

        const [maxRow] = await db
            .select({ maxPos: sql<number>`coalesce(max(${channels.position}), -1)` })
            .from(channels)
            .where(eq(channels.serverId, serverId))

        const nextPos = (maxRow?.maxPos ?? -1) + 1

        const [channel] = await db.insert(channels)
            .values({
                name: cleanName,
                type: channelType,
                serverId,
                position: nextPos,
            })
            .returning()

        getIO().to(`server:${serverId}`).emit('channel:created', { serverId, channel })

        res.status(201).json(channel)
    } catch {
        res.status(500).json({ message: 'Failed to create channel' })
    }
}

export const updateChannel = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
    const { name } = req.body
    const userId = req.userId!

    if (!name?.trim()) {
        res.status(400).json({ message: 'Nothing to update' })
        return
    }

    try {
        const [channel] = await db
            .select()
            .from(channels)
            .where(eq(channels.id, channelId))

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can update channels' })
            return
        }

        const cleanName = cleanChannelName(name, channel.type)

        if (cleanName.length > MAX_NAME_LENGTH) {
            res.status(400).json({ message: `Name is too long (max ${MAX_NAME_LENGTH})` })
            return
        }

        const [updated] = await db
            .update(channels)
            .set({ name: cleanName })
            .where(eq(channels.id, channelId))
            .returning()

        getIO().to(`server:${channel.serverId}`).emit('channel:updated', {
            serverId: channel.serverId,
            channel: updated
        })

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update channel' })
    }
}

export const deleteChannel = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
    const userId = req.userId!

    try {
        const [channel] = await db
            .select()
            .from(channels)
            .where(eq(channels.id, channelId))

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can delete channels' })
            return
        }

        await db.delete(channels).where(eq(channels.id, channelId))

        if (channel.type === 'VOICE') {
            clearVoiceChannel(channelId)
            await deleteVoiceRoom(channelId)
        }

        getIO().to(`server:${channel.serverId}`).emit('channel:deleted', {
            serverId: channel.serverId,
            channelId
        })

        res.json({ message: 'Channel deleted' })
    } catch {
        res.status(500).json({ message: 'Failed to delete channel' })
    }
}

export const reorderChannels = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const { channelIds } = req.body as { channelIds?: string[] }
    const userId = req.userId!

    if (!Array.isArray(channelIds) || channelIds.length === 0) {
        res.status(400).json({ message: 'channelIds array is required' })
        return
    }

    try {
        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can reorder channels' })
            return
        }

        await db.transaction(async (tx) => {
            for (let i = 0; i < channelIds.length; i++) {
                const cid = channelIds[i]
                if (!cid) continue
                await tx
                    .update(channels)
                    .set({ position: i })
                    .where(and(eq(channels.id, cid), eq(channels.serverId, serverId)))
            }
        })

        getIO().to(`server:${serverId}`).emit('channel:reordered', { serverId, channelIds })
        res.json({ ok: true })
    } catch {
        res.status(500).json({ message: 'Failed to reorder channels' })
    }
}
