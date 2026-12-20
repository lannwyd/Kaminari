import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

export type UploadKind = 'avatar' | 'icon' | 'attachment'

export interface UploadedMedia {
    url: string
    filename: string
    mimeType: string
    size: number
}

const MIME_BY_EXT: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
}

/** Verify actual image magic bytes rather than trusting client-supplied headers. */
export function detectImageType(buf: Buffer): { ext: 'png' | 'jpg' | 'webp' | 'gif'; mimeType: string } | null {
    if (buf.length < 12) return null

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
        buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
    ) {
        return { ext: 'png', mimeType: MIME_BY_EXT.png! }
    }

    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return { ext: 'jpg', mimeType: MIME_BY_EXT.jpg! }
    }

    // GIF: GIF87a or GIF89a
    const header6 = buf.subarray(0, 6).toString('ascii')
    if (header6 === 'GIF87a' || header6 === 'GIF89a') {
        return { ext: 'gif', mimeType: MIME_BY_EXT.gif! }
    }

    // WEBP: RIFF....WEBP
    if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
        return { ext: 'webp', mimeType: MIME_BY_EXT.webp! }
    }

    return null
}

function getCloudinaryConfig() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()
    if (!cloudName || !apiKey || !apiSecret) return null
    return { cloudName, apiKey, apiSecret }
}

const transformationFor = (kind: UploadKind, ext: string): string | null => {
    // Preserve animated GIFs without flattening frames
    if (ext === 'gif') return null
    if (kind === 'avatar' || kind === 'icon') {
        return 'c_fill,w_256,h_256,g_auto,q_auto:good,f_auto'
    }
    return 'c_limit,w_1280,h_1280,q_auto:good,f_auto'
}

async function uploadToCloudinary(
    buffer: Buffer,
    filename: string,
    mimeType: string,
    ext: string,
    kind: UploadKind,
    cfg: { cloudName: string; apiKey: string; apiSecret: string }
): Promise<UploadedMedia> {
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const folder = `kaminari/${kind}`
    const transformation = transformationFor(kind, ext)

    const paramsToSign: Record<string, string> = { folder, timestamp }
    if (transformation) paramsToSign.transformation = transformation

    const signBase = Object.keys(paramsToSign)
        .sort()
        .map((k) => `${k}=${paramsToSign[k]}`)
        .join('&') + cfg.apiSecret

    const signature = crypto.createHash('sha1').update(signBase).digest('hex')

    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), filename)
    form.append('api_key', cfg.apiKey)
    form.append('timestamp', timestamp)
    form.append('folder', folder)
    if (transformation) form.append('transformation', transformation)
    form.append('signature', signature)

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, {
        method: 'POST',
        body: form,
    })

    if (!res.ok) {
        const text = await res.text().catch(() => 'Cloudinary upload failed')
        throw new Error(text)
    }

    const data = (await res.json()) as { secure_url?: string; bytes?: number }
    if (!data.secure_url) throw new Error('Cloudinary did not return secure_url')

    return {
        url: data.secure_url,
        filename,
        mimeType,
        size: data.bytes ?? buffer.length,
    }
}

export const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'uploads')

async function uploadToLocalDisk(
    buffer: Buffer,
    filename: string,
    mimeType: string,
    ext: string,
    kind: UploadKind
): Promise<UploadedMedia> {
    const dir = path.join(LOCAL_UPLOADS_DIR, kind)
    await fs.mkdir(dir, { recursive: true })
    const storedName = `${crypto.randomUUID()}.${ext}`
    await fs.writeFile(path.join(dir, storedName), buffer)

    return {
        url: `/uploads/${kind}/${storedName}`,
        filename,
        mimeType,
        size: buffer.length,
    }
}

/** Validate and store an uploaded image using Cloudinary when configured or local disk otherwise. */
export async function storeImageUpload(
    file: { buffer: Buffer; originalname: string; size: number },
    kind: UploadKind
): Promise<UploadedMedia> {
    const detected = detectImageType(file.buffer)
    if (!detected) {
        throw new Error('Only PNG, JPEG, GIF, and WebP images are allowed')
    }

    const cleanName = path.basename(file.originalname || `image.${detected.ext}`).slice(0, 120)
    const cloudCfg = getCloudinaryConfig()

    if (cloudCfg) {
        return uploadToCloudinary(file.buffer, cleanName, detected.mimeType, detected.ext, kind, cloudCfg)
    }
    return uploadToLocalDisk(file.buffer, cleanName, detected.mimeType, detected.ext, kind)
}
