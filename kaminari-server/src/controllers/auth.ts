import type { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import type { AuthRequest } from '../middleware/auth.js'
import jwt from 'jsonwebtoken'
import { db } from '../db.js'
import { users } from '../schema.js'
import { eq, sql } from 'drizzle-orm'
import { validateEmail, validatePassword, validateUsername } from '../utils/validation.js'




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
            res.status(401).json({ message: 'Session invalid — please sign in again' })
            return
        }

        res.json(user)
    } catch {
        res.status(500).json({ message: 'Server error' })
    }
}

export const register = async (req: Request, res: Response) => {
    const { username, email, password } = req.body

    const usernameErr = validateUsername(username)
    if (usernameErr) {
        res.status(400).json({ message: usernameErr })
        return
    }

    const emailErr = validateEmail(email)
    if (emailErr) {
        res.status(400).json({ message: emailErr })
        return
    }

    const passwordErr = validatePassword(password)
    if (passwordErr) {
        res.status(400).json({ message: passwordErr })
        return
    }

    const cleanUsername = username.trim()
    const cleanEmail = email.trim().toLowerCase()

    try {
        const [existingName] = await db
            .select({ id: users.id })
            .from(users)
            .where(sql`lower(${users.username}) = lower(${cleanUsername})`)

        if (existingName) {
            res.status(409).json({ message: 'Username or email already used' })
            return
        }

        const hashed = await bcrypt.hash(password, 10)
        const [user] = await db.insert(users).values({
            username: cleanUsername,
            email: cleanEmail,
            password: hashed
        }).returning()

        if (!user) throw new Error('User insert returned no row')

        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })
        res.status(201).json({ token, user: { id: user.id, username: user.username, email: user.email } })
    } catch (error) {
        const code = (error as any)?.cause?.code ?? (error as any)?.code
        if (code === '23505') {
            res.status(409).json({ message: 'Username or email already used' })
            return
        }
        console.error('Registration error:', error instanceof Error ? error.message : 'Unknown error')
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