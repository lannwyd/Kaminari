import type { Response } from 'express'
import { db } from '../db.js'
import { directMessages, users } from '../schema.js'
import { eq, or, and, asc } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'

export const getConversation = async (req: AuthRequest, res: Response) => {
    const { userId: targetUserId } = req.params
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
            .orderBy(asc(directMessages.createdAt))

        res.json(messagesList)
    } catch {
        res.status(500).json({ message: 'Failed to fetch direct messages' })
    }
}

export const sendDirectMessage = async (req: AuthRequest, res: Response) => {
    const { userId: targetUserId } = req.params
    const { content } = req.body
    const userId = req.userId!

    if (!content?.trim()) {
        res.status(400).json({ message: 'Message content is required' })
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

        const [message] = await db
            .insert(directMessages)
            .values({
                content: content.trim(),
                senderId: userId,
                receiverId: targetUserId
            })
            .returning()

        res.status(201).json(message)
    } catch {
        res.status(500).json({ message: 'Failed to send direct message' })
    }
}