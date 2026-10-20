import { Router } from 'express'
import { verifyAuth } from '../middleware/auth.js'
import {
    getChannelMessages,
    createMessage,
    updateMessage,
    deleteMessage
} from '../controllers/messages.js'

const router = Router()

router.use(verifyAuth)

router.get('/channels/:channelId/messages', getChannelMessages)
router.post('/channels/:channelId/messages', createMessage)
router.patch('/messages/:messageId', updateMessage)
router.delete('/messages/:messageId', deleteMessage)

export default router