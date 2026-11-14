import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { getVoiceToken } from '../controllers/voice.js'

const router = Router()

router.use(authMiddleware)
router.post('/voice/:channelId/token', getVoiceToken)

export default router