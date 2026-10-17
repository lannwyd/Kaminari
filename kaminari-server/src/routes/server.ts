import { Router } from 'express'
import { createServer, getUserServers } from '../controllers/server.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)
router.post('/', createServer)
router.get('/', getUserServers)

export default router