import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
    getServerChannels,
    getChannel,
    createChannel,
    updateChannel,
    deleteChannel,
    reorderChannels,
} from '../controllers/channels.js'

const router = Router()

router.use(authMiddleware)

router.get('/servers/:serverId/channels', getServerChannels)
router.post('/servers/:serverId/channels', createChannel)
router.patch('/servers/:serverId/channels/reorder', reorderChannels)

router.get('/channels/:channelId', getChannel)
router.patch('/channels/:channelId', updateChannel)
router.delete('/channels/:channelId', deleteChannel)

export default router
