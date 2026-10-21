import { Router } from 'express'
import { updateMe, changePassword } from '../controllers/users.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)
router.patch('/me', updateMe)
router.patch('/me/password', changePassword)

export default router