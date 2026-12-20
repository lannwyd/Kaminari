import type { Response } from 'express'
import type { AuthRequest } from '../middleware/auth.js'
import { storeImageUpload, type UploadKind } from '../utils/storage.js'

const VALID_KINDS = new Set<UploadKind>(['avatar', 'icon', 'attachment'])

export const uploadImage = async (req: AuthRequest, res: Response) => {
    const rawKind = (typeof req.query.kind === 'string' ? req.query.kind : 'attachment') as UploadKind
    const kind: UploadKind = VALID_KINDS.has(rawKind) ? rawKind : 'attachment'

    if (!req.file) {
        res.status(400).json({ message: 'Image file is required' })
        return
    }

    try {
        const uploaded = await storeImageUpload(req.file, kind)
        res.status(201).json(uploaded)
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed'
        const status = message.includes('Only PNG') ? 400 : 500
        res.status(status).json({ message })
    }
}
