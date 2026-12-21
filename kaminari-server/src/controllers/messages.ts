import type { Response } from 'express'
import { db } from '../db.js'
import { attachments, channels, messageReactions, messages, serverMembers, servers, users } from '../schema.js'
import { eq, and, desc, lt, inArray } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO } from '../socket.js'
import { getParam } from '../utils/params.js'
import { validateSafeUrl } from '../utils/validation.js'

const MAX_LENGTH = 2000
const PAGE_SIZE = 50
const MAX_ATTACHMENTS = 4

export interface AttachmentInput {
    url: string
    filename: string
    mimeType: string
    size: number
}

export interface ReactionSummary {
    emoji: string
    count: number
    userIds: string[]
}

interface RawMessageRow {
    id: string
    content: string
    createdAt: Date | null
    updatedAt: Date | null
    replyToId: string | null
    user: { id: string; username: string; avatar: string | null }
}

async function hydrateChannelMessages(rows: RawMessageRow[]) {
    if (rows.length === 0) return []
    const ids = rows.map((r) => r.id)
    const replyIds = [...new Set(rows.map((r) => r.replyToId).filter((x): x is string => Boolean(x)))]

    const [attRows, reactRows, replyRows] = await Promise.all([
        db
            .select({
                id: attachments.id,
                url: attachments.url,
                filename: attachments.filename,
                mimeType: attachments.mimeType,
                size: attachments.size,
                messageId: attachments.messageId,
            })
            .from(attachments)
            .where(inArray(attachments.messageId, ids)),
        db
            .select({
                messageId: messageReactions.messageId,
                userId: messageReactions.userId,
                emoji: messageReactions.emoji,
            })
            .from(messageReactions)
            .where(inArray(messageReactions.messageId, ids)),
        replyIds.length > 0
            ? db
                  .select({
                      id: messages.id,
                      content: messages.content,
                      username: users.username,
                  })
                  .from(messages)
                  .innerJoin(users, eq(messages.userId, users.id))
                  .where(inArray(messages.id, replyIds))
            : Promise.resolve([]),
    ])

    const attByMsg = new Map<string, Omit<(typeof attRows)[number], 'messageId'>[]>()
    for (const a of attRows) {
        if (!a.messageId) continue
        const list = attByMsg.get(a.messageId) ?? []
        list.push({ id: a.id, url: a.url, filename: a.filename, mimeType: a.mimeType, size: a.size })
        attByMsg.set(a.messageId, list)
    }

    const reactByMsg = new Map<string, Map<string, Set<string>>>()
    for (const r of reactRows) {
        let byEmoji = reactByMsg.get(r.messageId)
        if (!byEmoji) {
            byEmoji = new Map()
            reactByMsg.set(r.messageId, byEmoji)
        }
        let usersSet = byEmoji.get(r.emoji)
        if (!usersSet) {
            usersSet = new Set()
            byEmoji.set(r.emoji, usersSet)
        }
        usersSet.add(r.userId)
    }

    const replyMap = new Map<string, { id: string; content: string; username: string }>()
    for (const rep of replyRows) {
        replyMap.set(rep.id, rep)
    }

    return rows.map((row) => {
        const emojiMap = reactByMsg.get(row.id)
        const reactions: ReactionSummary[] = emojiMap
            ? [...emojiMap.entries()].map(([emoji, set]) => ({
                  emoji,
                  count: set.size,
                  userIds: [...set],
              }))
            : []

        return {
            ...row,
            attachments: attByMsg.get(row.id) ?? [],
            reactions,
            replyTo: row.replyToId ? replyMap.get(row.replyToId) ?? null : null,
        }
    })
}

export const getChannelMessages = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
    const userId = req.userId!
    const beforeRaw = typeof req.query.before === 'string' ? req.query.before : undefined
    const beforeDate = beforeRaw ? new Date(beforeRaw) : null

    if (beforeRaw && (!beforeDate || Number.isNaN(beforeDate.getTime()))) {
        res.status(400).json({ message: 'Invalid before cursor' })
        return
    }

    try {
        const cond = beforeDate
            ? and(eq(messages.channelId, channelId), lt(messages.createdAt, beforeDate))
            : eq(messages.channelId, channelId)

        const [accessRows, rawRows] = await Promise.all([
            db
                .select({
                    channelId: channels.id,
                    channelType: channels.type,
                    memberId: serverMembers.id,
                })
                .from(channels)
                .leftJoin(
                    serverMembers,
                    and(eq(serverMembers.serverId, channels.serverId), eq(serverMembers.userId, userId))
                )
                .where(eq(channels.id, channelId)),
            db
                .select({
                    id: messages.id,
                    content: messages.content,
                    createdAt: messages.createdAt,
                    updatedAt: messages.updatedAt,
                    replyToId: messages.replyToId,
                    user: {
                        id: users.id,
                        username: users.username,
                        avatar: users.avatar
                    }
                })
                .from(messages)
                .innerJoin(users, eq(messages.userId, users.id))
                .where(cond)
                .orderBy(desc(messages.createdAt))
                .limit(PAGE_SIZE + 1),
        ])

        const access = accessRows[0]
        if (!access) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        if (access.channelType !== 'TEXT') {
            res.status(400).json({ message: 'Not a text channel' })
            return
        }

        if (!access.memberId) {
            res.status(403).json({ message: 'You are not a member of this server' })
            return
        }

        const hasMore = rawRows.length > PAGE_SIZE
        const slice = hasMore ? rawRows.slice(0, PAGE_SIZE) : rawRows
        const hydrated = await hydrateChannelMessages(slice.reverse())

        res.json({ messages: hydrated, hasMore })
    } catch {
        res.status(500).json({ message: 'Failed to fetch messages' })
    }
}

export const createMessage = async (req: AuthRequest, res: Response) => {
    const channelId = getParam(req, 'channelId')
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

    try {
        const [accessRows, userRows, replyRows] = await Promise.all([
            db
                .select({
                    channelId: channels.id,
                    channelType: channels.type,
                    channelName: channels.name,
                    serverId: channels.serverId,
                    serverName: servers.name,
                    memberId: serverMembers.id,
                })
                .from(channels)
                .innerJoin(servers, eq(servers.id, channels.serverId))
                .leftJoin(
                    serverMembers,
                    and(eq(serverMembers.serverId, channels.serverId), eq(serverMembers.userId, userId))
                )
                .where(eq(channels.id, channelId)),
            db
                .select({ id: users.id, username: users.username, avatar: users.avatar })
                .from(users)
                .where(eq(users.id, userId)),
            replyToId
                ? db
                      .select({
                          id: messages.id,
                          content: messages.content,
                          username: users.username,
                      })
                      .from(messages)
                      .innerJoin(users, eq(messages.userId, users.id))
                      .where(and(eq(messages.id, replyToId), eq(messages.channelId, channelId)))
                : Promise.resolve([]),
        ])

        const access = accessRows[0]
        if (!access) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        if (access.channelType !== 'TEXT') {
            res.status(400).json({ message: 'Not a text channel' })
            return
        }

        if (!access.memberId) {
            res.status(403).json({ message: 'You are not a member of this server' })
            return
        }

        const userRecord = userRows[0]
        if (!userRecord) throw new Error('User not found')

        const replyTarget = replyRows[0] ?? null

        const { created, savedAttachments } = await db.transaction(async (tx) => {
            const [inserted] = await tx
                .insert(messages)
                .values({
                    content: cleanContent,
                    userId,
                    channelId,
                    replyToId: replyTarget?.id ?? null,
                })
                .returning()

            if (!inserted) throw new Error('Insert failed')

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
                                  messageId: inserted.id,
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

        const payload = {
            id: created.id,
            content: created.content,
            createdAt: created.createdAt,
            updatedAt: created.updatedAt,
            replyToId: created.replyToId,
            user: userRecord,
            attachments: savedAttachments,
            reactions: [] as ReactionSummary[],
            replyTo: replyTarget,
            channelId,
        }
        getIO().to(`channel:${channelId}`).emit('message:new', payload)
        getIO().to(`server:${access.serverId}`).emit('channel:activity', {
            serverId: access.serverId,
            channelId,
            userId,
            serverName: access.serverName,
            channelName: access.channelName,
            username: userRecord.username,
            preview: cleanContent ? cleanContent.slice(0, 140) : 'Sent an attachment',
        })

        res.status(201).json(payload)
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

export const toggleReaction = async (req: AuthRequest, res: Response) => {
    const messageId = getParam(req, 'messageId')
    const { emoji } = req.body as { emoji?: string }
    const userId = req.userId!

    const cleanEmoji = typeof emoji === 'string' ? emoji.trim() : ''
    if (!cleanEmoji || cleanEmoji.length > 32) {
        res.status(400).json({ message: 'Valid emoji is required' })
        return
    }

    try {
        const [message] = await db.select().from(messages).where(eq(messages.id, messageId))
        if (!message) {
            res.status(404).json({ message: 'Message not found' })
            return
        }

        const [channel] = await db.select().from(channels).where(eq(channels.id, message.channelId))
        if (!channel) {
            res.status(404).json({ message: 'Channel not found' })
            return
        }

        const [member] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))
        if (!member) {
            res.status(403).json({ message: 'Forbidden' })
            return
        }

        const [existing] = await db
            .select()
            .from(messageReactions)
            .where(
                and(
                    eq(messageReactions.messageId, messageId),
                    eq(messageReactions.userId, userId),
                    eq(messageReactions.emoji, cleanEmoji)
                )
            )

        if (existing) {
            await db.delete(messageReactions).where(eq(messageReactions.id, existing.id))
        } else {
            await db.insert(messageReactions).values({ messageId, userId, emoji: cleanEmoji })
        }

        const rows = await db
            .select({ userId: messageReactions.userId, emoji: messageReactions.emoji })
            .from(messageReactions)
            .where(eq(messageReactions.messageId, messageId))

        const byEmoji = new Map<string, string[]>()
        for (const r of rows) {
            const list = byEmoji.get(r.emoji) ?? []
            list.push(r.userId)
            byEmoji.set(r.emoji, list)
        }

        const reactions: ReactionSummary[] = [...byEmoji.entries()].map(([e, userIds]) => ({
            emoji: e,
            count: userIds.length,
            userIds,
        }))

        const payload = { messageId, channelId: message.channelId, reactions }
        getIO().to(`channel:${message.channelId}`).emit('message:reaction', payload)
        res.json(payload)
    } catch {
        res.status(500).json({ message: 'Failed to update reaction' })
    }
}
