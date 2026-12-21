import type { Response } from 'express'
import { db } from '../db.js'
import { attachments, directMessages, users, friends } from '../schema.js'
import { eq, or, and, desc, lt, inArray, sql } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO } from '../socket.js'
import { getParam } from '../utils/params.js'
import { validateSafeUrl } from '../utils/validation.js'
import type { AttachmentInput } from './messages.js'

const MAX_LENGTH = 2000
const PAGE_SIZE = 50
const MAX_ATTACHMENTS = 4

async function hydrateDirectMessages(rows: (typeof directMessages.$inferSelect)[]) {
    if (rows.length === 0) return []
    const ids = rows.map((r) => r.id)
    const replyIds = [...new Set(rows.map((r) => r.replyToId).filter((x): x is string => Boolean(x)))]

    const [attRows, replyRows] = await Promise.all([
        db
            .select({
                id: attachments.id,
                url: attachments.url,
                filename: attachments.filename,
                mimeType: attachments.mimeType,
                size: attachments.size,
                dmId: attachments.dmId,
            })
            .from(attachments)
            .where(inArray(attachments.dmId, ids)),
        replyIds.length > 0
            ? db
                  .select({
                      id: directMessages.id,
                      content: directMessages.content,
                      username: users.username,
                  })
                  .from(directMessages)
                  .innerJoin(users, eq(directMessages.senderId, users.id))
                  .where(inArray(directMessages.id, replyIds))
            : Promise.resolve([]),
    ])

    const attByDm = new Map<string, Omit<(typeof attRows)[number], 'dmId'>[]>()
    for (const a of attRows) {
        if (!a.dmId) continue
        const list = attByDm.get(a.dmId) ?? []
        list.push({ id: a.id, url: a.url, filename: a.filename, mimeType: a.mimeType, size: a.size })
        attByDm.set(a.dmId, list)
    }

    const replyMap = new Map<string, { id: string; content: string; username: string }>()
    for (const rep of replyRows) replyMap.set(rep.id, rep)

    return rows.map((row) => ({
        ...row,
        attachments: attByDm.get(row.id) ?? [],
        replyTo: row.replyToId ? replyMap.get(row.replyToId) ?? null : null,
    }))
}

export const getDmList = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        // Fetch the single latest DM per conversation partner without arbitrary row caps
        const latestRows = await db.execute<{
            other_id: string
            content: string
            created_at: Date | null
        }>(sql`
            SELECT DISTINCT ON (other_id)
                CASE WHEN sender_id = ${userId} THEN receiver_id ELSE sender_id END AS other_id,
                content,
                created_at
            FROM direct_messages
            WHERE sender_id = ${userId} OR receiver_id = ${userId}
            ORDER BY other_id, created_at DESC
        `)

        const rows = latestRows.rows
            .slice()
            .sort((a, b) => {
                const ta = a.created_at ? new Date(a.created_at).getTime() : 0
                const tb = b.created_at ? new Date(b.created_at).getTime() : 0
                return tb - ta
            })

        const ids = rows.map((r) => r.other_id)
        if (ids.length === 0) {
            res.json([])
            return
        }

        const people = await db
            .select({ id: users.id, username: users.username, avatar: users.avatar })
            .from(users)
            .where(inArray(users.id, ids))

        const byId = new Map(people.map((p) => [p.id, p]))
        const result = rows
            .map((r) => {
                const user = byId.get(r.other_id)
                if (!user) return null
                return {
                    user,
                    lastMessage: {
                        content: r.content || 'Sent an attachment',
                        createdAt: r.created_at,
                    },
                }
            })
            .filter((x): x is NonNullable<typeof x> => x !== null)

        res.json(result)
    } catch {
        res.status(500).json({ message: 'Failed to fetch conversations' })
    }
}

export const getConversation = async (req: AuthRequest, res: Response) => {
    const targetUserId = getParam(req, 'userId')
    const userId = req.userId!
    const beforeRaw = typeof req.query.before === 'string' ? req.query.before : undefined
    const beforeDate = beforeRaw ? new Date(beforeRaw) : null

    if (beforeRaw && (!beforeDate || Number.isNaN(beforeDate.getTime()))) {
        res.status(400).json({ message: 'Invalid before cursor' })
        return
    }

    try {
        const pairCond = or(
            and(eq(directMessages.senderId, userId), eq(directMessages.receiverId, targetUserId)),
            and(eq(directMessages.senderId, targetUserId), eq(directMessages.receiverId, userId))
        )
        const cond = beforeDate ? and(pairCond, lt(directMessages.createdAt, beforeDate)) : pairCond

        const rawRows = await db
            .select()
            .from(directMessages)
            .where(cond)
            .orderBy(desc(directMessages.createdAt))
            .limit(PAGE_SIZE + 1)

        const hasMore = rawRows.length > PAGE_SIZE
        const slice = hasMore ? rawRows.slice(0, PAGE_SIZE) : rawRows
        const hydrated = await hydrateDirectMessages(slice.reverse())

        res.json({ messages: hydrated, hasMore })
    } catch {
        res.status(500).json({ message: 'Failed to fetch direct messages' })
    }
}

export const sendDirectMessage = async (req: AuthRequest, res: Response) => {
    const targetUserId = getParam(req, 'userId')
    const { content, replyToId, attachments: rawAttachments } = req.body as {
        content?: string
        replyToId?: string
        attachments?: AttachmentInput[]
    }
    const userId = req.userId!

    const cleanContent = typeof content === 'string' ? content.trim() : ''
    const validAttachments: AttachmentInput[] = Array.isArray(rawAttachments)
        ? rawAttachments.slice(0, MAX_ATTACHMENTS)
        : []

    if (!cleanContent && validAttachments.length === 0) {
        res.status(400).json({ message: 'Message content or attachment is required' })
        return
    }

    if (cleanContent.length > MAX_LENGTH) {
        res.status(400).json({ message: `Message is too long (max ${MAX_LENGTH})` })
        return
    }

    for (const att of validAttachments) {
        if (!att?.url || validateSafeUrl(att.url)) {
            res.status(400).json({ message: 'Invalid attachment URL' })
            return
        }
    }

    if (targetUserId === userId) {
        res.status(400).json({ message: 'You cannot message yourself' })
        return
    }

    try {
        const [targetRows, senderRows, blockedRows, replyRows] = await Promise.all([
            db.select({ id: users.id }).from(users).where(eq(users.id, targetUserId)),
            db.select({ username: users.username }).from(users).where(eq(users.id, userId)),
            db
                .select({ id: friends.id })
                .from(friends)
                .where(
                    and(
                        eq(friends.status, 'BLOCKED'),
                        or(
                            and(eq(friends.senderId, userId), eq(friends.receiverId, targetUserId)),
                            and(eq(friends.senderId, targetUserId), eq(friends.receiverId, userId))
                        )
                    )
                ),
            replyToId
                ? db
                      .select({
                          id: directMessages.id,
                          content: directMessages.content,
                          username: users.username,
                      })
                      .from(directMessages)
                      .innerJoin(users, eq(directMessages.senderId, users.id))
                      .where(
                          and(
                              eq(directMessages.id, replyToId),
                              or(
                                  and(eq(directMessages.senderId, userId), eq(directMessages.receiverId, targetUserId)),
                                  and(eq(directMessages.senderId, targetUserId), eq(directMessages.receiverId, userId))
                              )
                          )
                      )
                : Promise.resolve([]),
        ])

        if (!targetRows[0]) {
            res.status(404).json({ message: 'User not found' })
            return
        }

        if (blockedRows[0]) {
            res.status(403).json({ message: 'You cannot message this user' })
            return
        }

        const replyTarget = replyRows[0] ?? null

        const { created, savedAttachments } = await db.transaction(async (tx) => {
            const [inserted] = await tx
                .insert(directMessages)
                .values({
                    content: cleanContent,
                    senderId: userId,
                    receiverId: targetUserId,
                    replyToId: replyTarget?.id ?? null,
                })
                .returning()

            if (!inserted) throw new Error('DM insert failed')

            const insertedAtts =
                validAttachments.length > 0
                    ? await tx
                          .insert(attachments)
                          .values(
                              validAttachments.map((a) => ({
                                  url: a.url.trim(),
                                  filename: (a.filename || 'image').slice(0, 120),
                                  mimeType: (a.mimeType || 'image/png').slice(0, 64),
                                  size: Number(a.size) || 0,
                                  dmId: inserted.id,
                              }))
                          )
                          .returning({
                              id: attachments.id,
                              url: attachments.url,
                              filename: attachments.filename,
                              mimeType: attachments.mimeType,
                              size: attachments.size,
                          })
                    : []

            return { created: inserted, savedAttachments: insertedAtts }
        })

        const hydrated = {
            ...created,
            senderUsername: senderRows[0]?.username,
            attachments: savedAttachments,
            replyTo: replyTarget,
        }
        getIO().to(`user:${targetUserId}`).to(`user:${userId}`).emit('dm:new', hydrated)

        res.status(201).json(hydrated)
    } catch {
        res.status(500).json({ message: 'Failed to send direct message' })
    }
}

export const updateDirectMessage = async (req: AuthRequest, res: Response) => {
    const messageId = getParam(req, 'messageId')
    const { content } = req.body as { content?: string }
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
        const [msg] = await db.select().from(directMessages).where(eq(directMessages.id, messageId))
        if (!msg) {
            res.status(404).json({ message: 'Message not found' })
            return
        }
        if (msg.senderId !== userId) {
            res.status(403).json({ message: 'You can only edit your own messages' })
            return
        }

        const [updated] = await db
            .update(directMessages)
            .set({ content: content.trim(), updatedAt: new Date() })
            .where(eq(directMessages.id, messageId))
            .returning()

        getIO().to(`user:${msg.senderId}`).to(`user:${msg.receiverId}`).emit('dm:update', updated)
        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update direct message' })
    }
}

export const deleteDirectMessage = async (req: AuthRequest, res: Response) => {
    const messageId = getParam(req, 'messageId')
    const userId = req.userId!

    try {
        const [msg] = await db.select().from(directMessages).where(eq(directMessages.id, messageId))
        if (!msg) {
            res.status(404).json({ message: 'Message not found' })
            return
        }
        if (msg.senderId !== userId) {
            res.status(403).json({ message: 'You can only delete your own messages' })
            return
        }

        await db.delete(directMessages).where(eq(directMessages.id, messageId))
        const payload = { id: messageId, senderId: msg.senderId, receiverId: msg.receiverId }
        getIO().to(`user:${msg.senderId}`).to(`user:${msg.receiverId}`).emit('dm:delete', payload)
        res.json({ message: 'Direct message deleted' })
    } catch {
        res.status(500).json({ message: 'Failed to delete direct message' })
    }
}
