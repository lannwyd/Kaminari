import type { Response } from 'express'
import { randomBytes } from 'node:crypto'
import { db } from '../db.js'
import { invites, servers, serverMembers, users } from '../schema.js'
import { eq, and, or, isNull, lt, sql } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO, joinServerRoom } from '../socket.js'
import { getParam } from '../utils/params.js'

export const createInvite = async (req: AuthRequest, res: Response) => {
    const serverId = getParam(req, 'serverId')
    const { expiresInHours, maxUses } = req.body
    const userId = req.userId!

    try {
        const [requester] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId)))

        if (!requester || requester.role !== 'ADMIN') {
            res.status(403).json({ message: 'Only admins can create invites' })
            return
        }

        const hours = Number(expiresInHours) > 0
            ? Math.min(Number(expiresInHours), 24 * 30)
            : 24 * 7

        const [invite] = await db
            .insert(invites)
            .values({
                code: randomBytes(6).toString('base64url'),
                serverId,
                createdBy: userId,
                expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
                maxUses: Number(maxUses) > 0 ? Number(maxUses) : null
            })
            .returning()

        if (!invite) throw new Error('Invite insert returned no row')

        res.status(201).json({
            code: invite.code,
            expiresAt: invite.expiresAt,
            maxUses: invite.maxUses
        })
    } catch {
        res.status(500).json({ message: 'Failed to create invite' })
    }
}

export const joinByInvite = async (req: AuthRequest, res: Response) => {
    const code = getParam(req, 'code')
    const userId = req.userId!

    try {
        const [invite] = await db.select().from(invites).where(eq(invites.code, code))

        if (!invite) {
            res.status(404).json({ message: 'Invite not found' })
            return
        }

        if (invite.expiresAt && invite.expiresAt < new Date()) {
            res.status(410).json({ message: 'Invite has expired' })
            return
        }

        const [existing] = await db
            .select()
            .from(serverMembers)
            .where(and(eq(serverMembers.serverId, invite.serverId), eq(serverMembers.userId, userId)))

        if (existing) {
            res.status(409).json({ message: 'Already a member' })
            return
        }

        await db.transaction(async (tx) => {
            const [updated] = await tx
                .update(invites)
                .set({ uses: sql`${invites.uses} + 1` })
                .where(and(
                    eq(invites.id, invite.id),
                    or(isNull(invites.maxUses), lt(invites.uses, invites.maxUses))
                ))
                .returning()

            if (!updated) throw new Error('INVITE_FULL')

            await tx.insert(serverMembers).values({
                userId,
                serverId: invite.serverId,
                role: 'MEMBER'
            })
        })

        const [member] = await db
            .select({
                id: serverMembers.id,
                role: serverMembers.role,
                user: { id: users.id, username: users.username, avatar: users.avatar }
            })
            .from(serverMembers)
            .innerJoin(users, eq(serverMembers.userId, users.id))
            .where(and(eq(serverMembers.serverId, invite.serverId), eq(serverMembers.userId, userId)))

        if (member) {
            getIO().to(`server:${invite.serverId}`).emit('member:joined', { serverId: invite.serverId, member })
        }

        joinServerRoom(userId, invite.serverId)

        const [server] = await db.select().from(servers).where(eq(servers.id, invite.serverId))
        res.status(201).json(server)
    } catch (error) {
        if ((error as Error).message === 'INVITE_FULL') {
            res.status(410).json({ message: 'Invite has no uses left' })
            return
        }
        const pgCode = (error as any)?.cause?.code ?? (error as any)?.code
        if (pgCode === '23505') {
            res.status(409).json({ message: 'Already a member' })
            return
        }
        res.status(500).json({ message: 'Failed to join server' })
    }
}