import express, { type NextFunction, type Request, type Response } from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import multer from 'multer'
import { createServer } from 'http'
import { initSocket, getIO } from './socket.js'
import { checkDbHealth, pool } from './db.js'
import { attachLivekitProxy } from './utils/livekitProxy.js'
import { LOCAL_UPLOADS_DIR } from './utils/storage.js'
import { APP_VERSION } from './utils/version.js'
import { corsOriginHandler } from './utils/cors.js'

import authRouter from './routes/auth.js'
import serverRouter from './routes/server.js'
import channelsRouter from './routes/channels.js'
import directMessagesRouter from './routes/directMessages.js'
import friendsRouter from './routes/friends.js'
import messagesRouter from './routes/messages.js'
import usersRouter from './routes/users.js'
import invitesRouter from './routes/invites.js'
import voiceRouter from './routes/voice.js'
import uploadsRouter from './routes/uploads.js'
import readStatesRouter from './routes/readStates.js'

dotenv.config()

for (const key of ['DATABASE_URL', 'JWT_SECRET'] as const) {
    if (!process.env[key]) {
        console.error(`Missing required env var: ${key}`)
        process.exit(1)
    }
}

const app = express()
const PORT = Number(process.env.PORT) || 3000
const BIND_HOST = process.env.BIND_HOST?.trim() || '127.0.0.1'
const httpServer = createServer(app)

app.set('trust proxy', 1)

initSocket(httpServer)
attachLivekitProxy(app, httpServer)

// Close any stray WebSocket upgrade requests that belong to neither Socket.io nor /livekit
httpServer.on('upgrade', (req, socket) => {
    const url = req.url ?? ''
    if (!url.startsWith('/socket.io') && !url.startsWith('/livekit')) {
        socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n')
    }
})

const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    message: { message: 'Too many requests. Slow down.' },
    standardHeaders: true,
    legacyHeaders: false
})

app.use(cors({ origin: corsOriginHandler }))
app.use(express.json())
app.use('/uploads', express.static(LOCAL_UPLOADS_DIR, {
    setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff')
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
    }
}))
app.use('/api', generalLimiter)

app.use('/api/auth', authRouter)
app.use('/api/servers', serverRouter)
app.use('/api/users', usersRouter)
app.use('/api', channelsRouter)
app.use('/api', messagesRouter)
app.use('/api', friendsRouter)
app.use('/api', directMessagesRouter)
app.use('/api', voiceRouter)
app.use('/api', uploadsRouter)
app.use('/api', readStatesRouter)
app.use('/api/invites', invitesRouter)

app.get('/health', async (req: Request, res: Response) => {
    if (req.query.db === '1') {
        const dbOk = await checkDbHealth()
        res.status(dbOk ? 200 : 503).json({ ok: dbOk, db: dbOk, version: APP_VERSION })
        return
    }
    res.json({ ok: true, version: APP_VERSION })
})

app.get('/', (_req: Request, res: Response) => {
    res.json({ message: 'Kaminari server running', version: APP_VERSION })
})

app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: 'Not found' })
})

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ message: 'Image must be 5 MB or smaller' })
        return
    }
    console.error('Unhandled error:', err.message)
    res.status(500).json({ message: 'Server error' })
})

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason instanceof Error ? reason.message : reason)
})

let shuttingDown = false
const shutdown = async (signal: string) => {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`Shutting down (${signal})...`)
    getIO()?.close()
    await new Promise<void>((resolve) => httpServer.close(() => resolve()))
    await pool.end().catch(() => {})
    process.exit(0)
}

process.on('SIGINT', () => { void shutdown('SIGINT') })
process.on('SIGTERM', () => { void shutdown('SIGTERM') })

httpServer.listen(PORT, BIND_HOST, () => {
    console.log(`⚡️ Kaminari server v${APP_VERSION} running at http://${BIND_HOST}:${PORT}`)
})
