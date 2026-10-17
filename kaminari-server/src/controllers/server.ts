import type { Request, Response } from 'express'
import { db } from '../db.js'
import { servers, serverMembers } from '../schema.js'
import { eq } from 'drizzle-orm'
import type { AuthRequest } from '../middleware/auth.js'

export const createServer = async (req: AuthRequest, res: Response) => {
    const { name, icon } = req.body
    const userId = req.userId!
    try {
        const [server] = await db.insert(servers).values({ name, icon, ownerId: userId }).returning()
        await db.insert(serverMembers).values({ userId, serverId: server.id, role: 'ADMIN' })
        res.status(201).json(server)
    } catch {
        res.status(500).json({ message: 'Failed to create server' })
    }
}

export const getUserServers = async (req: AuthRequest, res: Response) => {
    const userId = req.userId!
    try {
        const members = await db.select().from(serverMembers).where(eq(serverMembers.userId, userId))
        const serverIds = members.map(m => m.serverId)
        if (serverIds.length === 0) return res.json([])
        const result = await db.select().from(servers).where(eq(servers.id, serverIds[0]))
        res.json(result)
    } catch {
        res.status(500).json({ message: 'Failed to fetch servers' })
    }
}