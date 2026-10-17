import express, { type Request, type Response } from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import authRouter from './routes/auth.js'
import serverRouter from './routes/server.js'
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api/servers', serverRouter)

app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Kaminari server running' })
})

app.listen(PORT, () => {
    console.log(`⚡️ Server running at http://localhost:${PORT}`)
})