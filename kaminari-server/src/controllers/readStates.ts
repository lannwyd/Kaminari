import type { Response } from 'express'
import { and, eq, inArray, ne, or, sql } from 'drizzle-orm'
import { db } from '../db.js'
import { channels, directMessages, friends, messages, readStates, serverMembers, users } from '../schema.js'
import type { AuthRequest } from '../middleware/auth.js'

export const getReadStates = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const memberships = await db
            .select({ serverId: serverMembers.serverId })
            .from(serverMembers)
            .where(eq(serverMembers.userId, userId))

        const serverIds = memberships.map((m) => m.serverId)
        const channelUnread: Record<string, { serverId: string; count: number }> = {}

        if (serverIds.length > 0) {
            const rows = await db
                .select({
                    channelId: channels.id,
                    serverId: channels.serverId,
                    count: sql<number>`count(${messages.id})::int`,
                })
                .from(channels)
                .leftJoin(
                    readStates,
                    and(
                        eq(readStates.userId, userId),
                        eq(readStates.targetType, 'CHANNEL'),
                        eq(readStates.targetId, channels.id)
                    )
                )
                .leftJoin(
                    messages,
                    and(
                        eq(messages.channelId, channels.id),
                        ne(messages.userId, userId),
                        sql`(${readStates.lastReadAt} IS NULL OR ${messages.createdAt} > ${readStates.lastReadAt})`
                    )
                )
                .where(and(inArray(channels.serverId, serverIds), eq(channels.type, 'TEXT')))
                .groupBy(channels.id, channels.serverId)

            for (const r of rows) {
                if (r.count > 0) {
                    channelUnread[r.channelId] = { serverId: r.serverId, count: r.count }
                }
            }
        }

        const dmRows = await db
            .select({
                senderId: directMessages.senderId,
                count: sql<number>`count(${directMessages.id})::int`,
            })
            .from(directMessages)
            .leftJoin(
                readStates,
                and(
                    eq(readStates.userId, userId),
                    eq(readStates.targetType, 'DM'),
                    eq(readStates.targetId, directMessages.senderId)
                )
            )
            .where(
                and(
                    eq(directMessages.receiverId, userId),
                    sql`(${readStates.lastReadAt} IS NULL OR ${directMessages.createdAt} > ${readStates.lastReadAt})`
                )
            )
            .groupBy(directMessages.senderId)

        const dmUnread: Record<string, number> = {}
        for (const r of dmRows) {
            if (r.count > 0) dmUnread[r.senderId] = r.count
        }

        res.json({ channels: channelUnread, dms: dmUnread })
    } catch {
        res.status(500).json({ message: 'Failed to load unread states' })
    }
}

export const markRead = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!
    const { targetType, targetId } = req.body as { targetType?: string; targetId?: string }

    if ((targetType !== 'CHANNEL' && targetType !== 'DM') || !targetId?.trim()) {
        res.status(400).json({ message: 'Valid targetType and targetId are required' })
        return
    }

    try {
        if (targetType === 'CHANNEL') {
            const [ch] = await db.select().from(channels).where(eq(channels.id, targetId))
            if (!ch) {
                res.status(404).json({ message: 'Channel not found' })
                return
            }
            const [member] = await db
                .select()
                .from(serverMembers)
                .where(and(eq(serverMembers.serverId, ch.serverId), eq(serverMembers.userId, userId)))
            if (!member) {
                res.status(403).json({ message: 'Forbidden' })
                return
            }
        } else {
            const [[targetUser], [blocked]] = await Promise.all([
                db.select({ id: users.id }).from(users).where(eq(users.id, targetId)),
                db
                    .select({ id: friends.id })
                    .from(friends)
                    .where(
                        and(
                            eq(friends.status, 'BLOCKED'),
                            or(
                                and(eq(friends.senderId, userId), eq(friends.receiverId, targetId)),
                                and(eq(friends.senderId, targetId), eq(friends.receiverId, userId))
                            )
                        )
                    ),
            ])
            if (!targetUser) {
                res.status(404).json({ message: 'User not found' })
                return
            }
            if (blocked) {
                res.status(403).json({ message: 'Forbidden' })
                return
            }
        }

        const now = new Date()
        await db
            .insert(readStates)
            .values({
                userId,
                targetType,
                targetId,
                lastReadAt: now,
            })
            .onConflictDoUpdate({
                target: [readStates.userId, readStates.targetType, readStates.targetId],
                set: { lastReadAt: sql`excluded.last_read_at` },
            })

        res.json({ ok: true, lastReadAt: now })
    } catch {
        res.status(500).json({ message: 'Failed to update read state' })
    }
}
