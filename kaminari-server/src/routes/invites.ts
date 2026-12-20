import { Router } from 'express'
import { joinByInvite, revokeInvite } from '../controllers/invites.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)
router.post('/:code/join', joinByInvite)
router.delete('/:inviteId', revokeInvite)

export default router
