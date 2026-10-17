import type { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { db } from '../db.js'
import { users } from '../schema.js'
import { eq } from 'drizzle-orm'

export const register = async (req: Request, res: Response) => {
    const { username, email, password } = req.body
    try {
        const hashed = await bcrypt.hash(password, 10)
        const [user] = await db.insert(users).values({
            username,
            email,
            password: hashed
        }).returning()
        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })
        res.status(201).json({ token, user: { id: user.id, username: user.username, email: user.email } })
    } catch (error) {
        console.error('Registration error:', error)

        res.status(400).json({ message: 'Registration failed. Check server console for details.' })
    }
}

export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body
    try {
        const [user] = await db.select().from(users).where(eq(users.email, email))
        if (!user) {
            res.status(404).json({ message: 'User not found' })
            return
        }
        const valid = await bcrypt.compare(password, user.password)
        if (!valid) {
            res.status(401).json({ message: 'Invalid password' })
            return
        }
        const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })
        res.json({ token, user: { id: user.id, username: user.username, email: user.email } })
    } catch {
        res.status(500).json({ message: 'Server error' })
    }
}