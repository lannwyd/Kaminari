import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
    getFriends,
    sendFriendRequest,
    updateFriendRequest,
    removeFriend, 
    getPendingRequests
} from '../controllers/friends.js'

const router = Router()

router.use(authMiddleware)

router.get('/friends', getFriends)
router.get('/friends/pending', getPendingRequests) 
router.post('/friends', sendFriendRequest)
router.patch('/friends/:requestId', updateFriendRequest)
router.delete('/friends/:friendshipId', removeFriend)

export default router