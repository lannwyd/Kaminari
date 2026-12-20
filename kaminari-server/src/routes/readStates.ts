import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { getReadStates, markRead } from '../controllers/readStates.js'

const router = Router()

router.use(authMiddleware)
router.get('/read-states', getReadStates)
router.put('/read-states', markRead)

export default router
