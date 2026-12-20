import { Router } from 'express'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import { authMiddleware } from '../middleware/auth.js'
import { uploadImage } from '../controllers/uploads.js'

const uploadLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 30,
    message: { message: 'Too many uploads. Please wait a few minutes.' },
    standardHeaders: true,
    legacyHeaders: false
})

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
})

const router = Router()

router.use(authMiddleware)
router.post('/uploads', uploadLimiter, upload.single('file'), uploadImage)

export default router
