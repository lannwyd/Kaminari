import type { Response } from 'express'
import { db } from '../db.js'
import { servers, serverMembers, channels, users } from '../schema.js'
import { eq, and, inArray } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO, joinServerRoom, leaveServerRooms } from '../socket.js'

const MAX_NAME_LENGTH = 100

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

    try {
        const server = await db.transaction(async (tx) => {
            const [s] = await tx.insert(servers)
                .values({ name: name.trim(), icon, ownerId: userId })
                .returning()

            await tx.insert(serverMembers)
                .values({ userId, serverId: s.id, role: 'ADMIN' })

            await tx.insert(channels)
                .values({ name: 'general', type: 'TEXT', serverId: s.id })

            return s
        })

        joinServerRoom(userId, server.id)

        res.status(201).json(server)
    } catch {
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
    const { serverId } = req.params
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
    const { serverId } = req.params
    const { name, icon } = req.body
    const userId = req.userId!

    const changes = {
        ...(name?.trim() && { name: name.trim() }),
        ...(icon !== undefined && { icon })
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

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update server' })
    }
}

export const deleteServer = async (req: AuthRequest, res: Response) => {
    const { serverId } = req.params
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

        await db.delete(servers).where(eq(servers.id, serverId))

        res.json({ message: 'Server deleted' })
    } catch {
        res.status(500).json({ message: 'Failed to delete server' })
    }
}

export const joinServer = async (req: AuthRequest, res: Response) => {
    const { serverId } = req.params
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

        const existing = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (existing.length > 0) {
            res.status(409).json({ message: 'Already a member' })
            return
        }

        await db.insert(serverMembers).values({ userId, serverId, role: 'MEMBER' })
        res.status(201).json({ message: 'Joined server' })
    } catch {
        res.status(500).json({ message: 'Failed to join server' })
    }
}

export const leaveServer = async (req: AuthRequest, res: Response) => {
    const { serverId } = req.params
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

        res.json({ message: 'Left server' })
    } catch {
        res.status(500).json({ message: 'Failed to leave server' })
    }
}

export const getServerMembers = async (req: AuthRequest, res: Response) => {
    const { serverId } = req.params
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
    const { serverId, memberId } = req.params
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

        getIO().to(`server:${serverId}`).emit('member:removed', { serverId, userId: memberId })
        await leaveServerRooms(memberId, serverId)

        res.json({ message: 'Member kicked' })
    } catch {
        res.status(500).json({ message: 'Failed to kick member' })
    }
}

export const updateMemberRole = async (req: AuthRequest, res: Response) => {
    const { serverId, memberId } = req.params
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