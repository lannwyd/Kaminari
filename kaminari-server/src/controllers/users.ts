import type { Response } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { users } from '../schema.js'
import { and, eq, ne, sql } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'
import { broadcastUserUpdated } from '../socket.js'
import { validatePassword, validateSafeUrl, validateUsername } from '../utils/validation.js'

export const updateMe = async (req: AuthRequest, res: Response) => {
    const { username, avatar } = req.body
    const userId = req.userId!

    if (username !== undefined) {
        const usernameErr = validateUsername(username)
        if (usernameErr) {
            res.status(400).json({ message: usernameErr })
            return
        }
    }

    if (avatar !== undefined) {
        const avatarErr = validateSafeUrl(avatar)
        if (avatarErr) {
            res.status(400).json({ message: avatarErr })
            return
        }
    }

    const cleanAvatar = typeof avatar === 'string' ? (avatar.trim() || null) : avatar

    const changes = {
        ...(username !== undefined && { username: username.trim() }),
        ...(avatar !== undefined && { avatar: cleanAvatar })
    }

    if (Object.keys(changes).length === 0) {
        res.status(400).json({ message: 'Nothing to update' })
        return
    }

    try {
        if (changes.username) {
            const [taken] = await db
                .select({ id: users.id })
                .from(users)
                .where(and(sql`lower(${users.username}) = lower(${changes.username})`, ne(users.id, userId)))

            if (taken) {
                res.status(409).json({ message: 'Username already used' })
                return
            }
        }

        const [updated] = await db
            .update(users)
            .set(changes)
            .where(eq(users.id, userId))
            .returning({
                id: users.id,
                username: users.username,
                email: users.email,
                avatar: users.avatar
            })

        if (updated) {
            void broadcastUserUpdated(updated)
        }
        res.json(updated)
    } catch (error) {
        const code = (error as any)?.cause?.code ?? (error as any)?.code
        if (code === '23505') {
            res.status(409).json({ message: 'Username already used' })
            return
        }
        res.status(500).json({ message: 'Failed to update profile' })
    }
}

export const changePassword = async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body
    const userId = req.userId!

    const passwordErr = validatePassword(newPassword)
    if (!currentPassword || passwordErr) {
        res.status(400).json({ message: passwordErr ?? 'Current password is required' })
        return
    }

    try {
        const [user] = await db.select().from(users).where(eq(users.id, userId))

        if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
            res.status(401).json({ message: 'Current password is wrong' })
            return
        }

        const hashed = await bcrypt.hash(newPassword, 10)
        await db.update(users).set({ password: hashed }).where(eq(users.id, userId))

        res.json({ message: 'Password changed' })
    } catch {
        res.status(500).json({ message: 'Failed to change password' })
    }
}