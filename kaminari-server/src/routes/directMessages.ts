import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
    getConversation,
    sendDirectMessage
} from '../controllers/directMessages.js'

const router = Router()

router.use(authMiddleware)

router.get('/users/:userId/messages', getConversation)
router.post('/users/:userId/messages', sendDirectMessage)

export default router