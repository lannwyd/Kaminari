import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
    getFriends,
    sendFriendRequest,
    updateFriendRequest,
    removeFriend,
    getPendingRequests,
    getOutgoingRequests,
    getBlockedUsers,
    blockUser,
} from '../controllers/friends.js'

const router = Router()

router.use(authMiddleware)
router.get('/friends/pending', getPendingRequests)
router.get('/friends/outgoing', getOutgoingRequests)
router.get('/friends/blocked', getBlockedUsers)
router.post('/friends/block', blockUser)
router.get('/friends', getFriends)
router.post('/friends', sendFriendRequest)
router.patch('/friends/:requestId', updateFriendRequest)
router.delete('/friends/:friendshipId', removeFriend)

export default router
