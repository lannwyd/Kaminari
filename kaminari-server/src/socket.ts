import { Server } from 'socket.io'
import type { Server as HttpServer } from 'http'
import jwt from 'jsonwebtoken'
import { db } from './db.js'
import { channels, serverMembers } from './schema.js'
import { eq, and } from 'drizzle-orm'

let io: Server
const online = new Map<string, Set<string>>()

export const getIO = () => io
export const getOnlineUserIds = () => [...online.keys()]

export const initSocket = (httpServer: HttpServer) => {
    io = new Server(httpServer, { cors: { origin: '*' } })

    // check the token (same as your test)
    io.use((socket, next) => {
        try {
            const decoded = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET!) as { userId: string }
            socket.data.userId = decoded.userId
            next()
        } catch {
            next(new Error('Invalid token'))
        }
    })

    io.on('connection', (socket) => {
        const userId = socket.data.userId as string

        // online list (same as your test)
        if (!online.has(userId)) online.set(userId, new Set())
        online.get(userId)!.add(socket.id)
        socket.emit('presence:list', getOnlineUserIds())
        socket.broadcast.emit('presence:online', userId)

        // a private room for this user (used for DMs)
        socket.join(`user:${userId}`)

        // join a channel, but only if the user is a member
        socket.on('channel:join', async (channelId: string) => {
            const [channel] = await db.select().from(channels).where(eq(channels.id, channelId))
            if (!channel) return

            const [member] = await db
                .select()
                .from(serverMembers)
                .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))
            if (!member) return

            socket.join(`channel:${channelId}`)
        })

        socket.on('channel:leave', (channelId: string) => {
            socket.leave(`channel:${channelId}`)
        })

        socket.on('disconnect', () => {
            const sockets = online.get(userId)
            sockets?.delete(socket.id)
            if (sockets?.size === 0) {
                online.delete(userId)
                io.emit('presence:offline', userId)
            }
        })
    })
}