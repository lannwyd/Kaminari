import { Router } from 'express'
import {
    createServer,
    getUserServers,
    getServer,
    updateServer,
    deleteServer,
    leaveServer,
    getServerMembers,
    kickMember,
    updateMemberRole, 
} from '../controllers/server.js'

import { createInvite } from '../controllers/invites.js'

import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.post('/', createServer)
router.get('/', getUserServers)
router.get('/:serverId', getServer)
router.patch('/:serverId', updateServer)
router.delete('/:serverId', deleteServer)

router.delete('/:serverId/leave', leaveServer)
router.post('/:serverId/invites', createInvite)

router.get('/:serverId/members', getServerMembers)
router.delete('/:serverId/members/:memberId', kickMember)
router.patch('/:serverId/members/:memberId/role', updateMemberRole)

export default router