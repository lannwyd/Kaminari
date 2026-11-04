import { Router } from 'express'
import { joinByInvite } from '../controllers/invites.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)
router.post('/:code/join', joinByInvite)

export default router