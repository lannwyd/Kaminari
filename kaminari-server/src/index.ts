import express, { type NextFunction, type Request, type Response } from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { createServer } from 'http'
import { initSocket } from './socket.js'

import authRouter from './routes/auth.js'
import serverRouter from './routes/server.js'
import channelsRouter from './routes/channels.js'
import directMessagesRouter from './routes/directMessages.js'
import friendsRouter from './routes/friends.js'
import messagesRouter from './routes/messages.js'
import usersRouter from './routes/users.js'
import invitesRouter from './routes/invites.js'
import voiceRouter from './routes/voice.js'

dotenv.config()

for (const key of ['DATABASE_URL', 'JWT_SECRET'] as const) {
    if (!process.env[key]) {
        console.error(`Missing required env var: ${key}`)
        process.exit(1)
    }
}

const app = express()
const PORT = process.env.PORT || 3000
const httpServer = createServer(app)

app.set('trust proxy', 1)

initSocket(httpServer)

const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    message: { message: 'Too many requests. Slow down.' },
    standardHeaders: true,
    legacyHeaders: false
})

app.use(cors())
app.use(express.json())
app.use('/api', generalLimiter)

app.use('/api/auth', authRouter)
app.use('/api/servers', serverRouter)
app.use('/api/users', usersRouter)
app.use('/api', channelsRouter)
app.use('/api', messagesRouter)
app.use('/api', friendsRouter)
app.use('/api', directMessagesRouter)
app.use('/api', voiceRouter)
app.use('/api/invites', invitesRouter)

app.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true })
})

app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Kaminari server running' })
})

app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: 'Not found' })
})

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled error:', err.message)
    res.status(500).json({ message: 'Server error' })
})

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled rejection:', reason instanceof Error ? reason.message : reason)
})

httpServer.listen(PORT, () => {
    console.log(`⚡️ Server running at http://localhost:${PORT}`)
})