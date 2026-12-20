import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
    getChannelMessages,
    createMessage,
    updateMessage,
    deleteMessage,
    toggleReaction,
} from '../controllers/messages.js'

const router = Router()

router.use(authMiddleware)

router.get('/channels/:channelId/messages', getChannelMessages)
router.post('/channels/:channelId/messages', createMessage)
router.patch('/messages/:messageId', updateMessage)
router.delete('/messages/:messageId', deleteMessage)
router.post('/messages/:messageId/reactions', toggleReaction)

export default router
