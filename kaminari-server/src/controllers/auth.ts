import type { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import type { AuthRequest } from '../middleware/auth.js'
import jwt from 'jsonwebtoken'
import { db } from '../db.js'
import { users } from '../schema.js'
import { eq } from 'drizzle-orm'




export const me = async (req: AuthRequest, res: Response) => {
    try {
        const [user] = await db
            .select({
                id: users.id,
                username: users.username,
                email: users.email,
                avatar: users.avatar
            })
            .from(users)
            .where(eq(users.id, req.userId!))

        if (!user) {
            res.status(404).json({ message: 'User not found' })
            return
        }

        res.json(user)
    } catch {
        res.status(500).json({ message: 'Server error' })
    }
}

export const register = async (req: Request, res: Response) => {
    const { username, email, password } = req.body

    if (!username?.trim() || !email?.trim() || !password || password.length < 6) {
        res.status(400).json({ message: 'Username, email and a password of 6+ characters are required' })
        return
    }

    try {
        const hashed = await bcrypt.hash(password, 10)
        const [user] = await db.insert(users).values({
            username: username.trim(),
            email: email.trim().toLowerCase(),
            password: hashed
        }).returning()

        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })
        res.status(201).json({ token, user: { id: user.id, username: user.username, email: user.email } })
    } catch (error) {
        const code = (error as any)?.cause?.code ?? (error as any)?.code
        if (code === '23505') {
            res.status(409).json({ message: 'Username or email already used' })
            return
        }
        console.error('Registration error:', error)
        res.status(500).json({ message: 'Server error' })
    }
}

export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body

    if (!email || !password) {
        res.status(400).json({ message: 'Email and password are required' })
        return
    }

    try {
        const [user] = await db.select().from(users)
            .where(eq(users.email, email.trim().toLowerCase()))

        if (!user || !(await bcrypt.compare(password, user.password))) {
            res.status(401).json({ message: 'Invalid email or password' })
            return
        }

        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })
        res.json({ token, user: { id: user.id, username: user.username, email: user.email } })
    } catch {
        res.status(500).json({ message: 'Server error' })
    }
}