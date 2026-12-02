import type { Response } from 'express'
import { db } from '../db.js'
import { messages, channels, serverMembers, users } from '../schema.js'
import { eq, and, desc } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO } from '../socket.js'
import { getParam } from '../utils/params.js'

const MAX_LENGTH = 2000

export const getChannelMessages = async (req: AuthRequest, res: Response) => {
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

        if (channel.type !== 'TEXT') {
            res.status(400).json({ message: 'Not a text channel' })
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

        const channelMessages = await db
            .select({
                id: messages.id,
                content: messages.content,
                createdAt: messages.createdAt,
                updatedAt: messages.updatedAt,
                user: {
                    id: users.id,
                    username: users.username,
                    avatar: users.avatar
                }
            })
            .from(messages)
            .innerJoin(users, eq(messages.userId, users.id))
            .where(eq(messages.channelId, channelId))
            .orderBy(desc(messages.createdAt))
            .limit(50)

        res.json(channelMessages.reverse())
    } catch {
        res.status(500).json({ message: 'Failed to fetch messages' })
    }
}

export const createMessage = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
    const { content } = req.body
    const userId = req.userId!

    if (!content?.trim()) {
        res.status(400).json({ message: 'Message content is required' })
        return
    }

    if (content.length > MAX_LENGTH) {
        res.status(400).json({ message: `Message is too long (max ${MAX_LENGTH})` })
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

        if (channel.type !== 'TEXT') {
            res.status(400).json({ message: 'Not a text channel' })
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

        const [newMessage] = await db
            .insert(messages)
            .values({
                content: content.trim(),
                userId,
                channelId
            })
            .returning()

        const [userRecord] = await db
            .select({ id: users.id, username: users.username, avatar: users.avatar })
            .from(users)
            .where(eq(users.id, userId))

        const full = { ...newMessage, user: userRecord }

        getIO().to(`channel:${channelId}`).emit('message:new', full)

        res.status(201).json(full)
    } catch {
        res.status(500).json({ message: 'Failed to send message' })
    }
}

export const updateMessage = async (req: AuthRequest, res: Response) => {
    const messageId = getParam(req, 'messageId')
    const { content } = req.body
    const userId = req.userId!

    if (!content?.trim()) {
        res.status(400).json({ message: 'Message content is required' })
        return
    }

    if (content.length > MAX_LENGTH) {
        res.status(400).json({ message: `Message is too long (max ${MAX_LENGTH})` })
        return
    }

    try {
        const [message] = await db
            .select()
            .from(messages)
            .where(eq(messages.id, messageId))

        if (!message) {
            res.status(404).json({ message: 'Message not found' })
            return
        }

        if (message.userId !== userId) {
            res.status(403).json({ message: 'You can only edit your own messages' })
            return
        }

        const [channel] = await db
            .select()
            .from(channels)
            .where(eq(channels.id, message.channelId))

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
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

        const [updated] = await db
            .update(messages)
            .set({ content: content.trim(), updatedAt: new Date() })
            .where(eq(messages.id, messageId))
            .returning()

        getIO().to(`channel:${message.channelId}`).emit('message:update', updated)

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update message' })
    }
}

export const deleteMessage = async (req: AuthRequest, res: Response) => {
    const messageId = getParam(req, 'messageId')
    const userId = req.userId!

    try {
        const [message] = await db
            .select()
            .from(messages)
            .where(eq(messages.id, messageId))

        if (!message) {
            res.status(404).json({ message: 'Message not found' })
            return
        }

        const [channel] = await db
            .select()
            .from(channels)
            .where(eq(channels.id, message.channelId))

        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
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

        if (message.userId !== userId && member.role !== 'ADMIN') {
            res.status(403).json({ message: 'You can only delete your own messages' })
            return
        }

        await db.delete(messages).where(eq(messages.id, messageId))

        getIO().to(`channel:${message.channelId}`).emit('message:delete', {
            id: messageId,
            channelId: message.channelId
        })

        res.json({ message: 'Message deleted' })
    } catch {
        res.status(500).json({ message: 'Failed to delete message' })
    }
}