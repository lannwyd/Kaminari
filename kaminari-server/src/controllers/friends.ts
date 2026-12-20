import type { Response } from 'express'
import { db } from '../db.js'
import { friends, users } from '../schema.js'
import { eq, or, and, inArray, sql } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { getIO, syncMutualPresence } from '../socket.js'
import { getParam } from '../utils/params.js'

export const getFriends = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const friendships = await db
            .select()
            .from(friends)
            .where(
                and(
                    or(eq(friends.senderId, userId), eq(friends.receiverId, userId)),
                    eq(friends.status, 'ACCEPTED')
                )
            )

        const friendIds = friendships.map(f => (f.senderId === userId ? f.receiverId : f.senderId))

        if (friendIds.length === 0) {
            res.json([])
            return
        }

        const friendList = await db
            .select({
                id: users.id,
                username: users.username,
                avatar: users.avatar
            })
            .from(users)
            .where(inArray(users.id, friendIds))

        const result = friendList.map(u => ({
            ...u,
            friendshipId: friendships.find(
                f => f.senderId === u.id || f.receiverId === u.id
            )!.id
        }))

        res.json(result)
    } catch {
        res.status(500).json({ message: 'Failed to fetch friends' })
    }
}

export const getPendingRequests = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const pending = await db
            .select({
                id: friends.id,
                status: friends.status,
                sender: {
                    id: users.id,
                    username: users.username,
                    avatar: users.avatar
                }
            })
            .from(friends)
            .innerJoin(users, eq(friends.senderId, users.id))
            .where(and(eq(friends.receiverId, userId), eq(friends.status, 'PENDING')))

        res.json(pending)
    } catch {
        res.status(500).json({ message: 'Failed to fetch pending requests' })
    }
}

export const getOutgoingRequests = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const outgoing = await db
            .select({
                id: friends.id,
                status: friends.status,
                receiver: {
                    id: users.id,
                    username: users.username,
                    avatar: users.avatar
                }
            })
            .from(friends)
            .innerJoin(users, eq(friends.receiverId, users.id))
            .where(and(eq(friends.senderId, userId), eq(friends.status, 'PENDING')))

        res.json(outgoing)
    } catch {
        res.status(500).json({ message: 'Failed to fetch outgoing requests' })
    }
}

export const getBlockedUsers = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!

    try {
        const blocked = await db
            .select({
                id: friends.id,
                user: {
                    id: users.id,
                    username: users.username,
                    avatar: users.avatar
                }
            })
            .from(friends)
            .innerJoin(users, eq(friends.receiverId, users.id))
            .where(and(eq(friends.senderId, userId), eq(friends.status, 'BLOCKED')))

        res.json(blocked)
    } catch {
        res.status(500).json({ message: 'Failed to fetch blocked users' })
    }
}

export const sendFriendRequest = async (req: AuthRequest, res: Response) => {
    const { username } = req.body
    const userId = req.userId!

    if (!username?.trim()) {
        res.status(400).json({ message: 'Username is required' })
        return
    }

    try {
        const [targetUser] = await db
            .select()
            .from(users)
            .where(sql`lower(${users.username}) = lower(${username.trim()})`)

        if (!targetUser) {
            res.status(404).json({ message: 'User not found' })
            return
        }

        if (targetUser.id === userId) {
            res.status(400).json({ message: 'You cannot friend yourself' })
            return
        }

        const [existing] = await db
            .select()
            .from(friends)
            .where(
                or(
                    and(eq(friends.senderId, userId), eq(friends.receiverId, targetUser.id)),
                    and(eq(friends.senderId, targetUser.id), eq(friends.receiverId, userId))
                )
            )

        if (existing) {
            res.status(409).json({ message: 'Friend relationship already exists' })
            return
        }

        const [request] = await db
            .insert(friends)
            .values({
                senderId: userId,
                receiverId: targetUser.id,
                status: 'PENDING'
            })
            .returning()

        if (!request) throw new Error('Friend insert returned no row')

        getIO().to(`user:${targetUser.id}`).emit('friend:request', { id: request.id })

        res.status(201).json(request)
    } catch {
        res.status(500).json({ message: 'Failed to send friend request' })
    }
}

export const blockUser = async (req: AuthRequest, res: Response) => {
    const { userId: targetUserId } = req.body as { userId?: string }
    const userId = req.userId!

    if (!targetUserId || targetUserId === userId) {
        res.status(400).json({ message: 'Valid target user is required' })
        return
    }

    try {
        const [target] = await db.select({ id: users.id }).from(users).where(eq(users.id, targetUserId))
        if (!target) {
            res.status(404).json({ message: 'User not found' })
            return
        }

        const [existing] = await db
            .select()
            .from(friends)
            .where(
                or(
                    and(eq(friends.senderId, userId), eq(friends.receiverId, targetUserId)),
                    and(eq(friends.senderId, targetUserId), eq(friends.receiverId, userId))
                )
            )

        if (existing) {
            if (existing.status === 'BLOCKED') {
                res.status(400).json({ message: 'Block already exists' })
                return
            }
            const [updated] = await db
                .update(friends)
                .set({ status: 'BLOCKED', senderId: userId, receiverId: targetUserId })
                .where(eq(friends.id, existing.id))
                .returning()
            getIO().to(`user:${targetUserId}`).emit('friend:removed', { id: existing.id })
            res.json(updated)
            return
        }

        const [created] = await db
            .insert(friends)
            .values({ senderId: userId, receiverId: targetUserId, status: 'BLOCKED' })
            .returning()
        res.status(201).json(created)
    } catch {
        res.status(500).json({ message: 'Failed to block user' })
    }
}

export const updateFriendRequest = async (req: AuthRequest, res: Response) => {
    const requestId = getParam(req, 'requestId')
    const { status } = req.body
    const userId = req.userId!

    if (!['ACCEPTED', 'BLOCKED'].includes(status)) {
        res.status(400).json({ message: 'Invalid status update' })
        return
    }

    try {
        const [request] = await db
            .select()
            .from(friends)
            .where(eq(friends.id, requestId))

        if (!request) {
            res.status(404).json({ message: 'Friend request not found' })
            return
        }

        if (request.receiverId !== userId && request.senderId !== userId) {
            res.status(403).json({ message: 'Unauthorized' })
            return
        }

        if (request.status === 'BLOCKED') {
            res.status(400).json({ message: 'Remove the block first' })
            return
        }

        if (status === 'ACCEPTED') {
            if (request.receiverId !== userId) {
                res.status(403).json({ message: 'Only the receiver can accept friend requests' })
                return
            }
            if (request.status !== 'PENDING') {
                res.status(400).json({ message: 'Request is not pending' })
                return
            }
        }

        const otherId = request.senderId === userId ? request.receiverId : request.senderId

        const [updated] = await db
            .update(friends)
            .set(status === 'BLOCKED'
                ? { status, senderId: userId, receiverId: otherId }
                : { status })
            .where(eq(friends.id, requestId))
            .returning()

        if (status === 'ACCEPTED') {
            getIO()
                .to(`user:${request.senderId}`)
                .to(`user:${request.receiverId}`)
                .emit('friend:accepted', { id: requestId })
            syncMutualPresence(request.senderId, request.receiverId)
        } else if (status === 'BLOCKED') {
            getIO().to(`user:${otherId}`).emit('friend:removed', { id: requestId })
        }

        res.json(updated)
    } catch {
        res.status(500).json({ message: 'Failed to update friend request' })
    }
}

export const removeFriend = async (req: AuthRequest, res: Response) => {
    const friendshipId = getParam(req, 'friendshipId')
    const userId = req.userId!

    try {
        const [request] = await db
            .select()
            .from(friends)
            .where(eq(friends.id, friendshipId))

        if (!request) {
            res.status(404).json({ message: 'Friendship not found' })
            return
        }

        if (request.receiverId !== userId && request.senderId !== userId) {
            res.status(403).json({ message: 'Unauthorized' })
            return
        }

        if (request.status === 'BLOCKED' && request.senderId !== userId) {
            res.status(403).json({ message: 'Only the user who blocked can unblock' })
            return
        }

        await db.delete(friends).where(eq(friends.id, friendshipId))

        const otherId = request.senderId === userId ? request.receiverId : request.senderId
        getIO().to(`user:${otherId}`).emit('friend:removed', { id: friendshipId })

        res.json({ message: 'Friend removed' })
    } catch {
        res.status(500).json({ message: 'Failed to remove friend' })
    }
}
