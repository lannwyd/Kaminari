import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
    getConversation,
    sendDirectMessage,
    getDmList,
    updateDirectMessage,
    deleteDirectMessage,
} from '../controllers/directMessages.js'

const router = Router()

router.use(authMiddleware)

router.get('/users/:userId/messages', getConversation)
router.post('/users/:userId/messages', sendDirectMessage)
router.patch('/dms/:messageId', updateDirectMessage)
router.delete('/dms/:messageId', deleteDirectMessage)
router.get('/dms', getDmList)

export default router
