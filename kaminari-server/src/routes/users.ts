import { Router } from 'express'
import { updateMe, changePassword } from '../controllers/users.js'
import { authMiddleware } from '../middleware/auth.js'
import { authLimiter } from './auth.js'

const router = Router()

router.use(authMiddleware)
router.patch('/me', updateMe)
router.patch('/me/password', authLimiter, changePassword)

export default router