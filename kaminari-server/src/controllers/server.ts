import type { Response } from 'express'
import { db } from '../db.js'
import { servers, serverMembers, serverBans, channels, users } from '../schema.js'
import { eq, and, inArray, desc } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO, joinServerRoom, leaveServerRooms, clearVoiceChannel } from '../socket.js'
import { getParam } from '../utils/params.js'
import { deleteVoiceRooms, removeUserFromServerVoice } from '../utils/livekit.js'
import { validateSafeUrl } from '../utils/validation.js'

const MAX_NAME_LENGTH = 100
const MAX_OWNED_SERVERS = 25

export const createServer = async (req: AuthRequest, res: Response) => {
    const { name, icon } = req.body
    const userId = req.userId!

    if (!name?.trim()) {
        res.status(400).json({ message: 'Server name is required' })
        return
    }

    if (name.trim().length > MAX_NAME_LENGTH) {
        res.status(400).json({ message: `Name is too long (max ${MAX_NAME_LENGTH})` })
        return
    }

    const iconErr = validateSafeUrl(icon)
    if (iconErr) {
        res.status(400).json({ message: iconErr })
        return
    }

    const cleanIcon = typeof icon === 'string' ? (icon.trim() || null) : icon

    try {
        const owned = await db
            .select({ id: servers.id })
            .from(servers)
            .where(eq(servers.ownerId, userId))

        if (owned.length >= MAX_OWNED_SERVERS) {
            res.status(400).json({ message: `You can own at most ${MAX_OWNED_SERVERS} servers` })
            return
        }

        const server = await db.transaction(async (tx) => {
            const [s] = await tx.insert(servers)
                .values({ name: name.trim(), icon: cleanIcon, ownerId: userId })
                .returning()

            if (!s) throw new Error('Server insert returned no row')

            await tx.insert(serverMembers)
                .values({ userId, serverId: s.id, role: 'ADMIN' })

            await tx.insert(channels)
                .values({ name: 'general', type: 'TEXT', serverId: s.id })

            return s
        })

        // the owner joins the room of the new server
        joinServerRoom(userId, server.id)

        res.status(201).json(server)
    } catch (err) {
        const code = (err as any)?.cause?.code ?? (err as any)?.code
        if (code === '23503') {
            res.status(401).json({ message: 'Session expired or account not found — please sign in again' })
            return
        }
        console.error('Create server error:', err instanceof Error ? err.message : 'Unknown error')
        res.status(500).json({ message: 'Failed to create server' })
    }
}

export const getUserServers = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const memberships = await db
            .select()
            .from(serverMembers)
            .where(eq(serverMembers.userId, userId))

        if (memberships.length === 0) {
            res.json([])
            return
        }

        const serverIds = memberships.map(m => m.serverId)
        const result = await db
            .select()
            .from(servers)
            .where(inArray(servers.id, serverIds))

        res.json(result)
    } catch {
        res.status(500).json({ message: 'Failed to fetch servers' })
    }
}

export const getServer = async (req: AuthRequest, res: Response) => {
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

        const [server] = await db
            .select()
            .from(servers)
            .where(eq(servers.id, serverId))

        if (!server) {
            res.status(404).json({ message: 'Server not found' })
            return
        }

        res.json(server)
    } catch {
        res.status(500).json({ message: 'Failed to fetch server' })
    }
}

export const updateServer = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const { name, icon } = req.body
    const userId = req.userId!

    if (icon !== undefined) {
        const iconErr = validateSafeUrl(icon)
        if (iconErr) {
            res.status(400).json({ message: iconErr })
            return
        }
    }

    const cleanIcon = typeof icon === 'string' ? (icon.trim() || null) : icon

    const changes = {
        ...(name?.trim() && { name: name.trim() }),
        ...(icon !== undefined && { icon: cleanIcon })
    }

    if (Object.keys(changes).length === 0) {
        res.status(400).json({ message: 'Nothing to update' })
        return
    }

    if (name && name.trim().length > MAX_NAME_LENGTH) {
        res.status(400).json({ message: `Name is too long (max ${MAX_NAME_LENGTH})` })
        return
    }

    try {
        const [server] = await db
            .select()
            .from(servers)
            .where(eq(servers.id, serverId))

        if (!server) {
            res.status(404).json({ message: 'Server not found' })
            return
        }

        if (server.ownerId !== userId) {
            res.status(403).json({ message: 'Only the owner can update this server' })
            return
        }

        const [updated] = await db
            .update(servers)
            .set(changes)
            .where(eq(servers.id, serverId))
            .returning()

        getIO().to(`server:${serverId}`).emit('server:updated', updated)

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update server' })
    }
}

export const deleteServer = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const userId = req.userId!

    try {
        const [server] = await db
            .select()
            .from(servers)
            .where(eq(servers.id, serverId))

        if (!server) {
            res.status(404).json({ message: 'Server not found' })
            return
        }

        if (server.ownerId !== userId) {
            res.status(403).json({ message: 'Only the owner can delete this server' })
            return
        }

        // get the channel ids first. After the delete they are gone.
        const channelList = await db
            .select({ id: channels.id, type: channels.type })
            .from(channels)
            .where(eq(channels.serverId, serverId))

        await db.delete(servers).where(eq(servers.id, serverId))

        // tell everyone, then take them out of all the rooms
        getIO().to(`server:${serverId}`).emit('server:deleted', { serverId })
        const rooms = [
            `server:${serverId}`,
            ...channelList.flatMap((c) => [`channel:${c.id}`, `voice:${c.id}`])
        ]
        getIO().in(`server:${serverId}`).socketsLeave(rooms)

        const voiceIds = channelList.filter((c) => c.type === 'VOICE').map((c) => c.id)
        for (const id of voiceIds) clearVoiceChannel(id)
        await deleteVoiceRooms(voiceIds)

        res.json({ message: 'Server deleted' })
    } catch {
        res.status(500).json({ message: 'Failed to delete server' })
    }
}

export const leaveServer = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const userId = req.userId!

    try {
        const [server] = await db
            .select()
            .from(servers)
            .where(eq(servers.id, serverId))

        if (!server) {
            res.status(404).json({ message: 'Server not found' })
            return
        }

        if (server.ownerId === userId) {
            res.status(400).json({ message: 'Owner cannot leave. Delete the server instead.' })
            return
        }

        await db
            .delete(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        getIO().to(`server:${serverId}`).emit('member:removed', { serverId, userId })
        await leaveServerRooms(userId, serverId)
        await removeUserFromServerVoice(serverId, userId)

        res.json({ message: 'Left server' })
    } catch {
        res.status(500).json({ message: 'Failed to leave server' })
    }
}

export const getServerMembers = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const userId = req.userId!

    try {
        const [me] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!me) {
            res.status(403).json({ message: 'You are not a member of this server' })
            return
        }

        const members = await db
            .select({
                id: serverMembers.id,
                role: serverMembers.role,
                user: {
                    id: users.id,
                    username: users.username,
                    avatar: users.avatar
                }
            })
            .from(serverMembers)
            .innerJoin(users, eq(serverMembers.userId, users.id))
            .where(eq(serverMembers.serverId, serverId))

        res.json(members)
    } catch {
        res.status(500).json({ message: 'Failed to fetch members' })
    }
}

export const kickMember = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const memberId = getParam(req, 'memberId')
    const userId = req.userId!

    try {
        const [server] = await db
            .select()
            .from(servers)
            .where(eq(servers.id, serverId))

        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!server || !requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can kick members' })
            return
        }

        if (memberId === server.ownerId) {
            res.status(400).json({ message: 'You cannot kick the owner' })
            return
        }

        if (memberId === userId) {
            res.status(400).json({ message: 'You cannot kick yourself' })
            return
        }

        const [target] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))

        if (!target) {
            res.status(404).json({ message: 'Member not found' })
            return
        }

        if (target.role === 'ADMIN' && server.ownerId !== userId) {
            res.status(403).json({ message: 'Only the owner can kick an admin' })
            return
        }

        await db
            .delete(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))

        // send the event first, while the kicked user is still in the room
        getIO().to(`server:${serverId}`).emit('member:removed', { serverId, userId: memberId })
        await leaveServerRooms(memberId, serverId)
        await removeUserFromServerVoice(serverId, memberId)

        res.json({ message: 'Member kicked' })
    } catch {
        res.status(500).json({ message: 'Failed to kick member' })
    }
}

export const updateMemberRole = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const memberId = getParam(req, 'memberId')
    const { role } = req.body
    const userId = req.userId!

    if (!['ADMIN', 'MEMBER'].includes(role)) {
        res.status(400).json({ message: 'Invalid role' })
        return
    }

    try {
        const [server] = await db
            .select()
            .from(servers)
            .where(eq(servers.id, serverId))

        if (!server || server.ownerId !== userId) {
            res.status(403).json({ message: 'Only the owner can change roles' })
            return
        }

        if (memberId === server.ownerId) {
            res.status(400).json({ message: 'You cannot change the owner role' })
            return
        }

        const [updated] = await db
            .update(serverMembers)
            .set({ role })
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))
            .returning()

        if (!updated) {
            res.status(404).json({ message: 'Member not found' })
            return
        }

        getIO().to(`server:${serverId}`).emit('member:role', { serverId, userId: memberId, role })

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update role' })
    }
}

export const getServerBans = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const userId = req.userId!

    try {
        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can view bans' })
            return
        }

        const bans = await db
            .select({
                id: serverBans.id,
                userId: serverBans.userId,
                reason: serverBans.reason,
                createdAt: serverBans.createdAt,
                username: users.username,
                avatar: users.avatar,
            })
            .from(serverBans)
            .innerJoin(users, eq(serverBans.userId, users.id))
            .where(eq(serverBans.serverId, serverId))
            .orderBy(desc(serverBans.createdAt))

        res.json(bans)
    } catch {
        res.status(500).json({ message: 'Failed to fetch bans' })
    }
}

export const banMember = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const memberId = getParam(req, 'memberId')
    const { reason } = req.body as { reason?: string }
    const userId = req.userId!

    try {
        const [server] = await db.select().from(servers).where(eq(servers.id, serverId))
        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!server || !requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can ban members' })
            return
        }

        if (memberId === server.ownerId) {
            res.status(400).json({ message: 'You cannot ban the owner' })
            return
        }

        if (memberId === userId) {
            res.status(400).json({ message: 'You cannot ban yourself' })
            return
        }

        const [target] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))

        if (target && target.role === 'ADMIN' && server.ownerId !== userId) {
            res.status(403).json({ message: 'Only the owner can ban an admin' })
            return
        }

        const cleanReason = typeof reason === 'string' ? (reason.trim().slice(0, 200) || null) : null

        await db.transaction(async (tx) => {
            await tx
                .insert(serverBans)
                .values({
                    serverId,
                    userId: memberId,
                    bannedBy: userId,
                    reason: cleanReason,
                })
                .onConflictDoNothing()

            await tx
                .delete(serverMembers)
                .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))
        })

        getIO().to(`server:${serverId}`).emit('member:removed', { serverId, userId: memberId })
        await leaveServerRooms(memberId, serverId)
        await removeUserFromServerVoice(serverId, memberId)

        res.json({ message: 'Member banned' })
    } catch {
        res.status(500).json({ message: 'Failed to ban member' })
    }
}

export const unbanMember = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const memberId = getParam(req, 'memberId')
    const userId = req.userId!

    try {
        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can unban members' })
            return
        }

        await db
            .delete(serverBans)
            .where(and(eq(serverBans.serverId, serverId), eq(serverBans.userId, memberId)))

        res.json({ message: 'User unbanned' })
    } catch {
        res.status(500).json({ message: 'Failed to unban user' })
    }
}

export const transferOwnership = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const { memberId } = req.body as { memberId?: string }
    const userId = req.userId!

    if (!memberId) {
        res.status(400).json({ message: 'memberId is required' })
        return
    }

    try {
        const [server] = await db.select().from(servers).where(eq(servers.id, serverId))
        if (!server) {
            res.status(404).json({ message: 'Server not found' })
            return
        }

        if (server.ownerId !== userId) {
            res.status(403).json({ message: 'Only the owner can transfer ownership' })
            return
        }

        if (memberId === userId) {
            res.status(400).json({ message: 'You already own this server' })
            return
        }

        const [target] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))

        if (!target) {
            res.status(404).json({ message: 'Target user is not a server member' })
            return
        }

        const updated = await db.transaction(async (tx) => {
            const [s] = await tx
                .update(servers)
                .set({ ownerId: memberId })
                .where(eq(servers.id, serverId))
                .returning()

            await tx
                .update(serverMembers)
                .set({ role: 'ADMIN' })
                .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, memberId)))

            return s
        })

        getIO().to(`server:${serverId}`).emit('server:updated', updated)
        getIO().to(`server:${serverId}`).emit('member:role', { serverId, userId: memberId, role: 'ADMIN' })

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to transfer ownership' })
    }
}
