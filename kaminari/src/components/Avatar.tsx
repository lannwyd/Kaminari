interface AvatarProps {
    src?: string | null
    size?: string
    faded?: boolean
}

/** Circular user avatar with a gray fallback. */
export default function Avatar({ src, size = "w-8 h-8", faded = false }: AvatarProps) {
    const fadeClass = faded ? "opacity-50" : ""
    return src ? (
        <img src={src} alt="" className={`${size} rounded-full object-cover ${fadeClass}`} />
    ) : (
        <div className={`${size} rounded-full bg-gray-600 ${fadeClass}`} />
    )
}
