import { Server, type Socket } from 'socket.io'
import type { Server as HttpServer } from 'http'
import jwt from 'jsonwebtoken'
import { db } from './db.js'
import { channels, serverMembers } from './schema.js'
import { eq, and } from 'drizzle-orm'

let io: Server
const online = new Map<string, Set<string>>()

export const getIO = () => io
export const getOnlineUserIds = () => [...online.keys()]

export const joinServerRoom = (userId: string, serverId: string) => {
    io.in(`user:${userId}`).socketsJoin(`server:${serverId}`)
}

export const leaveServerRooms = async (userId: string, serverId: string) => {
    const rooms = [`server:${serverId}`]
    try {
        const list = await db.select({ id: channels.id }).from(channels).where(eq(channels.serverId, serverId))
        for (const c of list) rooms.push(`channel:${c.id}`, `voice:${c.id}`)
    } catch (error) {
        console.error('leaveServerRooms failed', error)
    }
    io.in(`user:${userId}`).socketsLeave(rooms)
}

const joinMyServers = async (socket: Socket, userId: string) => {
    try {
        const list = await db
            .select({ serverId: serverMembers.serverId })
            .from(serverMembers)
            .where(eq(serverMembers.userId, userId))
        if (list.length > 0) socket.join(list.map((m) => `server:${m.serverId}`))
    } catch (error) {
        console.error('joinMyServers failed', error)
    }
}

const getMemberChannel = async (channelId: string, userId: string) => {
    const [channel] = await db.select().from(channels).where(eq(channels.id, channelId))
    if (!channel) return null

    const [member] = await db
        .select()
        .from(serverMembers)
        .where(and(eq(serverMembers.serverId, channel.serverId), eq(serverMembers.userId, userId)))

    return member ? channel : null
}

export const initSocket = (httpServer: HttpServer) => {
    io = new Server(httpServer, { cors: { origin: '*' } })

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

        const isFirstTab = !online.has(userId)
        if (isFirstTab) online.set(userId, new Set())
        online.get(userId)!.add(socket.id)

        socket.emit('presence:list', getOnlineUserIds())
        if (isFirstTab) socket.broadcast.emit('presence:online', userId)

        socket.join(`user:${userId}`)
        joinMyServers(socket, userId)

        socket.on('channel:join', async (channelId: string) => {
            try {
                const channel = await getMemberChannel(channelId, userId)
                if (!channel || channel.type !== 'TEXT') return

                socket.join(`channel:${channelId}`)
            } catch (error) {
                console.error('channel:join failed', error)
            }
        })

        socket.on('channel:leave', (channelId: string) => {
            socket.leave(`channel:${channelId}`)
        })

        socket.on('typing:start', (channelId: string) => {
            if (!socket.rooms.has(`channel:${channelId}`)) return
            socket.to(`channel:${channelId}`).emit('typing:start', { userId, channelId })
        })

        socket.on('typing:stop', (channelId: string) => {
            if (!socket.rooms.has(`channel:${channelId}`)) return
            socket.to(`channel:${channelId}`).emit('typing:stop', { userId, channelId })
        })

        socket.on('voice:join', async (channelId: string) => {
            try {
                const channel = await getMemberChannel(channelId, userId)
                if (!channel || channel.type !== 'VOICE') return

                socket.join(`voice:${channelId}`)
                socket.to(`voice:${channelId}`).emit('voice:user_joined', { userId, channelId })
            } catch (error) {
                console.error('voice:join failed', error)
            }
        })

        socket.on('voice:leave', (channelId: string) => {
            if (!socket.rooms.has(`voice:${channelId}`)) return
            socket.leave(`voice:${channelId}`)
            socket.to(`voice:${channelId}`).emit('voice:user_left', { userId, channelId })
        })

        socket.on('disconnecting', () => {
            for (const room of socket.rooms) {
                if (room.startsWith('voice:')) {
                    const channelId = room.slice('voice:'.length)
                    socket.to(room).emit('voice:user_left', { userId, channelId })
                }
            }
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