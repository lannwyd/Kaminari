import { Server, type Socket } from 'socket.io'
import type { Server as HttpServer } from 'http'
import jwt from 'jsonwebtoken'
import { db } from './db.js'
import { channels, friends, serverMembers } from './schema.js'
import { eq, and, or, inArray } from 'drizzle-orm'
import { isAllowedOrigin } from './utils/cors.js'

let io: Server
const online = new Map<string, Set<string>>()
const voicePresence = new Map<string, { serverId: string; userIds: Set<string> }>()

export const getIO = () => io
export const isUserOnline = (userId: string) => (online.get(userId)?.size ?? 0) > 0
export const getOnlineUserIds = () => [...online.keys()]

export const clearVoiceChannel = (channelId: string) => {
    voicePresence.delete(channelId)
}

const emitVoiceState = (channelId: string, serverId: string) => {
    const entry = voicePresence.get(channelId)
    io.to(`server:${serverId}`).emit('voice:state', {
        serverId,
        channelId,
        userIds: entry ? [...entry.userIds] : []
    })
}

const removeFromVoice = (channelId: string, userId: string) => {
    const entry = voicePresence.get(channelId)
    if (!entry || !entry.userIds.delete(userId)) return
    const { serverId } = entry
    if (entry.userIds.size === 0) voicePresence.delete(channelId)
    emitVoiceState(channelId, serverId)
}

export const joinServerRoom = (userId: string, serverId: string) => {
    io.in(`user:${userId}`).socketsJoin(`server:${serverId}`)
}

export const leaveServerRooms = async (userId: string, serverId: string) => {
    const rooms = [`server:${serverId}`]
    try {
        const list = await db.select({ id: channels.id }).from(channels).where(eq(channels.serverId, serverId))
        for (const c of list) {
            rooms.push(`channel:${c.id}`, `voice:${c.id}`)
            removeFromVoice(c.id, userId)
        }
    } catch (error) {
        console.error('leaveServerRooms failed', error)
    }
    io.in(`user:${userId}`).socketsLeave(rooms)
}

/** Collect user IDs who share a server or an accepted friendship with userId. */
const getVisiblePeerIds = async (userId: string, myServerIds?: string[]): Promise<Set<string>> => {
    const peers = new Set<string>()
    try {
        const serverIds = myServerIds ?? (
            await db
                .select({ serverId: serverMembers.serverId })
                .from(serverMembers)
                .where(eq(serverMembers.userId, userId))
        ).map((m) => m.serverId)

        if (serverIds.length > 0) {
            const coMembers = await db
                .select({ userId: serverMembers.userId })
                .from(serverMembers)
                .where(inArray(serverMembers.serverId, serverIds))
            for (const row of coMembers) {
                if (row.userId !== userId) peers.add(row.userId)
            }
        }

        const friendRows = await db
            .select({ senderId: friends.senderId, receiverId: friends.receiverId })
            .from(friends)
            .where(
                and(
                    eq(friends.status, 'ACCEPTED'),
                    or(eq(friends.senderId, userId), eq(friends.receiverId, userId))
                )
            )
        for (const row of friendRows) {
            const otherId = row.senderId === userId ? row.receiverId : row.senderId
            if (otherId !== userId) peers.add(otherId)
        }
    } catch (error) {
        console.error('getVisiblePeerIds failed', error)
    }
    return peers
}

const emitToUsers = (userIds: Iterable<string>, event: string, payload: unknown) => {
    if (!io) return
    let target = io.to([])
    let hasRecipients = false
    for (const id of userIds) {
        target = target.to(`user:${id}`)
        hasRecipients = true
    }
    if (hasRecipients) target.emit(event, payload)
}

/** Broadcast updated profile fields to self and visible peers (friends + shared server co-members). */
export const broadcastUserUpdated = async (user: {
    id: string
    username: string
    avatar: string | null
}) => {
    if (!io) return
    const peers = await getVisiblePeerIds(user.id)
    peers.add(user.id)
    emitToUsers(peers, 'user:updated', user)
}

/** Notify two users of each other's current online status (e.g. after friend accept). */
export const syncMutualPresence = (userA: string, userB: string) => {
    if (!io) return
    if (isUserOnline(userA)) io.to(`user:${userB}`).emit('presence:online', userA)
    if (isUserOnline(userB)) io.to(`user:${userA}`).emit('presence:online', userB)
}

/** Notify a newly joined server member of online members, and broadcast their presence to the server. */
export const syncServerJoinPresence = async (userId: string, serverId: string) => {
    if (!io) return
    try {
        const members = await db
            .select({ userId: serverMembers.userId })
            .from(serverMembers)
            .where(eq(serverMembers.serverId, serverId))

        const peerIds = members.map((m) => m.userId).filter((id) => id !== userId)
        for (const peerId of peerIds) {
            if (isUserOnline(peerId)) {
                io.to(`user:${userId}`).emit('presence:online', peerId)
            }
        }
        if (isUserOnline(userId)) {
            emitToUsers(peerIds, 'presence:online', userId)
        }
    } catch (error) {
        console.error('syncServerJoinPresence failed', error)
    }
}

const joinMyServers = async (socket: Socket, userId: string): Promise<string[]> => {
    try {
        const list = await db
            .select({ serverId: serverMembers.serverId })
            .from(serverMembers)
            .where(eq(serverMembers.userId, userId))
        const serverIds = list.map((m) => m.serverId)
        if (serverIds.length > 0) socket.join(serverIds.map((id) => `server:${id}`))
        return serverIds
    } catch (error) {
        console.error('joinMyServers failed', error)
        return []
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
    io = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                if (isAllowedOrigin(origin)) {
                    callback(null, true)
                } else {
                    callback(new Error('Origin not allowed by CORS'))
                }
            }
        },
        // Prevent engine.io from racing with /livekit WebSocket upgrades
        destroyUpgrade: false
    })

    io.use((socket, next) => {
        try {
            const decoded = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET!, {
                algorithms: ['HS256']
            }) as { userId: string }
            socket.data.userId = decoded.userId
            next()
        } catch {
            next(new Error('Invalid token'))
        }
    })

    io.on('connection', async (socket) => {
        const userId = socket.data.userId as string

        const isFirstTab = !online.has(userId)
        if (isFirstTab) online.set(userId, new Set())
        online.get(userId)!.add(socket.id)

        socket.join(`user:${userId}`)
        const myServerIds = await joinMyServers(socket, userId)
        const serverIds = new Set(myServerIds)

        const visiblePeers = await getVisiblePeerIds(userId, myServerIds)
        const visibleOnline = [userId]
        for (const peerId of visiblePeers) {
            if (isUserOnline(peerId)) visibleOnline.push(peerId)
        }
        socket.emit('presence:list', visibleOnline)

        if (isFirstTab) {
            emitToUsers([userId, ...visiblePeers], 'presence:online', userId)
        }

        // Send active voice channel snapshot for this user's servers
        for (const [channelId, entry] of voicePresence) {
            if (serverIds.has(entry.serverId)) {
                socket.emit('voice:state', {
                    serverId: entry.serverId,
                    channelId,
                    userIds: [...entry.userIds]
                })
            }
        }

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

                for (const room of socket.rooms) {
                    if (room.startsWith('voice:') && room !== `voice:${channelId}`) {
                        const prevId = room.slice('voice:'.length)
                        socket.leave(room)
                        socket.to(room).emit('voice:user_left', { userId, channelId: prevId })
                        removeFromVoice(prevId, userId)
                    }
                }

                socket.join(`voice:${channelId}`)
                let entry = voicePresence.get(channelId)
                if (!entry) {
                    entry = { serverId: channel.serverId, userIds: new Set() }
                    voicePresence.set(channelId, entry)
                }
                entry.userIds.add(userId)

                emitVoiceState(channelId, channel.serverId)
            } catch (error) {
                console.error('voice:join failed', error)
            }
        })

        socket.on('voice:leave', (channelId: string) => {
            if (socket.rooms.has(`voice:${channelId}`)) {
                socket.leave(`voice:${channelId}`)
            }
            removeFromVoice(channelId, userId)
        })

        socket.on('disconnecting', () => {
            for (const room of socket.rooms) {
                if (room.startsWith('voice:')) {
                    const channelId = room.slice('voice:'.length)
                    removeFromVoice(channelId, userId)
                }
            }
        })

        socket.on('disconnect', async () => {
            const sockets = online.get(userId)
            sockets?.delete(socket.id)
            if (sockets?.size === 0) {
                online.delete(userId)
                const peers = await getVisiblePeerIds(userId)
                emitToUsers([userId, ...peers], 'presence:offline', userId)
            }
        })
    })
}
