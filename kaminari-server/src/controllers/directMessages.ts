import type { Response } from 'express'
import { db } from '../db.js'
import { directMessages, users, friends } from '../schema.js'
import { eq, or, and, desc, inArray } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO } from '../socket.js'
import { getParam } from '../utils/params.js'

const MAX_LENGTH = 2000

export const getDmList = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const rows = await db
            .select()
            .from(directMessages)
            .where(or(eq(directMessages.senderId, userId), eq(directMessages.receiverId, userId)))
            .orderBy(desc(directMessages.createdAt))
            .limit(500)

        const lastByUser = new Map<string, (typeof rows)[number]>()
        for (const m of rows) {
            const otherId = m.senderId === userId ? m.receiverId : m.senderId
            if (!lastByUser.has(otherId)) lastByUser.set(otherId, m)
        }

        const ids = [...lastByUser.keys()]
        if (ids.length === 0) {
            res.json([])
            return
        }

        const people = await db
            .select({ id: users.id, username: users.username, avatar: users.avatar })
            .from(users)
            .where(inArray(users.id, ids))

        const result = [...lastByUser.entries()].map(([id, m]) => ({
            user: people.find(p => p.id === id)!,
            lastMessage: { content: m.content, createdAt: m.createdAt }
        }))

        res.json(result)
    } catch {
        res.status(500).json({ message: 'Failed to fetch conversations' })
    }
}

export const getConversation = async (req: AuthRequest, res: Response) => {
    const targetUserId = getParam(req, 'userId')
    const userId = req.userId!

    try {
        const messagesList = await db
            .select()
            .from(directMessages)
            .where(
                or(
                    and(eq(directMessages.senderId, userId), eq(directMessages.receiverId, targetUserId)),
                    and(eq(directMessages.senderId, targetUserId), eq(directMessages.receiverId, userId))
                )
            )
            .orderBy(desc(directMessages.createdAt))
            .limit(50)

        res.json(messagesList.reverse())
    } catch {
        res.status(500).json({ message: 'Failed to fetch direct messages' })
    }
}

export const sendDirectMessage = async (req: AuthRequest, res: Response) => {
    const targetUserId = getParam(req, 'userId')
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

    if (targetUserId === userId) {
        res.status(400).json({ message: 'You cannot message yourself' })
        return
    }

    try {
        const [targetUser] = await db
            .select()
            .from(users)
            .where(eq(users.id, targetUserId))

        if (!targetUser) {
            res.status(404).json({ message: 'User not found' })
            return
        }

        const [blocked] = await db
            .select()
            .from(friends)
            .where(and(
                eq(friends.status, 'BLOCKED'),
                or(
                    and(eq(friends.senderId, userId), eq(friends.receiverId, targetUserId)),
                    and(eq(friends.senderId, targetUserId), eq(friends.receiverId, userId))
                )
            ))

        if (blocked) {
            res.status(403).json({ message: 'You cannot message this user' })
            return
        }

        const [message] = await db
            .insert(directMessages)
            .values({
                content: content.trim(),
                senderId: userId,
                receiverId: targetUserId
            })
            .returning()

        getIO().to(`user:${targetUserId}`).to(`user:${userId}`).emit('dm:new', message)

        res.status(201).json(message)
    } catch {
        res.status(500).json({ message: 'Failed to send direct message' })
    }
}