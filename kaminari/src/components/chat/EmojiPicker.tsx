import { useEffect, useMemo, useRef, useState } from "react"
import { Search, Clock } from "lucide-react"
import {
    EMOJI_CATEGORIES,
    EMOJI_LIST,
    getRecentEmojis,
    recordRecentEmoji,
    searchEmojis,
    type EmojiCategoryId,
    type EmojiEntry,
} from "../../lib/emojis"

interface EmojiPickerProps {
    onSelect: (emoji: string) => void
    onClose: () => void
    align?: "left" | "right"
}

export default function EmojiPicker({ onSelect, onClose, align = "right" }: EmojiPickerProps) {
    const [query, setQuery] = useState("")
    const [activeCategory, setActiveCategory] = useState<EmojiCategoryId | "recent">("faces")
    const [recent, setRecent] = useState<string[]>(() => getRecentEmojis())
    const [hovered, setHovered] = useState<EmojiEntry | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        searchRef.current?.focus()
    }, [])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose()
        }
        const onPointerDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                onClose()
            }
        }
        window.addEventListener("keydown", onKey)
        window.addEventListener("mousedown", onPointerDown)
        return () => {
            window.removeEventListener("keydown", onKey)
            window.removeEventListener("mousedown", onPointerDown)
        }
    }, [onClose])

    const visibleEntries = useMemo(() => {
        if (query.trim()) return searchEmojis(query)
        if (activeCategory === "recent") {
            const byEmoji = new Map(EMOJI_LIST.map((e) => [e.emoji, e]))
            return recent.map((emoji) => byEmoji.get(emoji) ?? {
                emoji,
                name: emoji,
                shortcodes: [],
                category: "faces" as const,
            })
        }
        return EMOJI_LIST.filter((e) => e.category === activeCategory)
    }, [query, activeCategory, recent])

    const handlePick = (emoji: string) => {
        setRecent(recordRecentEmoji(emoji))
        onSelect(emoji)
    }

    return (
        <div
            ref={containerRef}
            onClick={(e) => e.stopPropagation()}
            className={`w-76 bg-raised border border-line rounded-xl shadow-2xl overflow-hidden flex flex-col z-40 ${
                align === "left" ? "origin-bottom-left" : "origin-bottom-right"
            }`}
        >
            <div className="p-2.5 border-b border-line flex items-center gap-2 bg-surface">
                <Search size={14} className="text-fg-muted shrink-0" />
                <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search emoji..."
                    className="w-full bg-transparent text-xs text-fg placeholder:text-fg-muted outline-none"
                />
            </div>

            {!query.trim() && (
                <div className="flex items-center gap-1 px-2 py-1.5 border-b border-line/70 bg-base/40">
                    {recent.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setActiveCategory("recent")}
                            title="Recently used"
                            className={`p-1.5 rounded-md text-xs transition cursor-pointer ${
                                activeCategory === "recent"
                                    ? "bg-brand-soft text-fg"
                                    : "text-fg-muted hover:text-fg hover:bg-hover"
                            }`}
                        >
                            <Clock size={14} />
                        </button>
                    )}
                    {EMOJI_CATEGORIES.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveCategory(cat.id)}
                            title={cat.label}
                            className={`px-2 py-1 rounded-md text-sm leading-none transition cursor-pointer ${
                                activeCategory === cat.id
                                    ? "bg-brand-soft ring-1 ring-brand/40"
                                    : "hover:bg-hover opacity-80 hover:opacity-100"
                            }`}
                        >
                            {cat.icon}
                        </button>
                    ))}
                </div>
            )}

            <div className="h-52 overflow-y-auto p-2 grid grid-cols-8 gap-1 content-start">
                {visibleEntries.length === 0 ? (
                    <p className="col-span-8 text-xs text-fg-muted text-center py-8">No matching emojis</p>
                ) : (
                    visibleEntries.map((item) => (
                        <button
                            key={`${item.category}-${item.emoji}`}
                            type="button"
                            onClick={() => handlePick(item.emoji)}
                            onMouseEnter={() => setHovered(item)}
                            onMouseLeave={() => setHovered(null)}
                            className="h-8 w-8 flex items-center justify-center rounded-lg text-lg leading-none hover:bg-hover active:scale-95 transition cursor-pointer"
                            title={item.shortcodes[0] ? `:${item.shortcodes[0]}:` : item.name}
                        >
                            {item.emoji}
                        </button>
                    ))
                )}
            </div>

            <div className="px-3 py-1.5 border-t border-line bg-surface flex items-center justify-between text-[11px] text-fg-muted min-h-[28px]">
                {hovered ? (
                    <span className="truncate text-fg-2">
                        <span className="mr-1.5">{hovered.emoji}</span>
                        {hovered.shortcodes[0] ? `:${hovered.shortcodes[0]}:` : hovered.name}
                    </span>
                ) : (
                    <span>Tip: type :fire: or click to insert</span>
                )}
            </div>
        </div>
    )
}
