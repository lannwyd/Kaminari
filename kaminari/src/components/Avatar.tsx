import { resolveAssetUrl } from "../lib/api"

interface AvatarProps {
    src?: string | null
    size?: string
    faded?: boolean
}

/** Circular user avatar with a gray fallback. */
export default function Avatar({ src, size = "w-8 h-8", faded = false }: AvatarProps) {
    const resolved = resolveAssetUrl(src)
    const fadeClass = faded ? "opacity-50" : ""
    return resolved ? (
        <img src={resolved} alt="" className={`${size} rounded-full object-cover ${fadeClass}`} />
    ) : (
        <div className={`${size} rounded-full bg-hover ${fadeClass}`} />
    )
}
