import express, { type Request, type Response } from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import { createServer } from 'http'
import { initSocket } from './socket.js'

import authRouter from './routes/auth.js'
import serverRouter from './routes/server.js'
import channelsRouter from './routes/channels.js'
import directMessagesRouter from './routes/directMessages.js'
import friendsRouter from './routes/friends.js'
import messagesRouter from './routes/messages.js'
import usersRouter from './routes/users.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000
const httpServer = createServer(app)

initSocket(httpServer)

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api/servers', serverRouter)
app.use('/api/channels', channelsRouter)
app.use('/api/dms', directMessagesRouter)
app.use('/api/friends', friendsRouter)
app.use('/api/messages', messagesRouter)
app.use('/api/users', usersRouter)

app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Kaminari server running' })
})

httpServer.listen(PORT, () => {
    console.log(`⚡️ Server running at http://localhost:${PORT}`)
})