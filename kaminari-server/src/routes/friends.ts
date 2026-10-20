import { Router } from 'express'
import { verifyAuth } from '../middleware/auth.js'
import {
    getFriends,
    sendFriendRequest,
    updateFriendRequest,
    removeFriend
} from '../controllers/friends.js'

const router = Router()

router.use(verifyAuth)

router.get('/friends', getFriends)
router.post('/friends', sendFriendRequest)
router.patch('/friends/:requestId', updateFriendRequest)
router.delete('/friends/:friendshipId', removeFriend)

export default router