import type { ReactNode } from "react"
import { openUrl } from "@tauri-apps/plugin-opener"
import { replaceEmojiShortcodes } from "./emojis"

const handleLinkClick = (e: React.MouseEvent, href: string) => {
    e.preventDefault()
    let hostLabel = href
    try {
        const parsed = new URL(href)
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return
        hostLabel = parsed.hostname
    } catch {
        return
    }
    const ok = window.confirm(`Open external link in your browser?\n\nDomain: ${hostLabel}\nURL: ${href}`)
    if (!ok) return
    openUrl(href).catch(() => {
        window.open(href, "_blank", "noopener,noreferrer")
    })
}

const TOKEN_RE = /(\*\*[^*\n]+?\*\*|~~[^~\n]+?~~|\*[^*\n]+?\*|`[^`\n]+?`|https?:\/\/[^\s<]+[^<.,:;"')\]\s])/g

const renderInline = (text: string, keyPrefix: string): ReactNode[] => {
    const out: ReactNode[] = []
    let lastIndex = 0
    let idx = 0

    for (const match of text.matchAll(TOKEN_RE)) {
        const start = match.index ?? 0
        if (start > lastIndex) {
            out.push(replaceEmojiShortcodes(text.slice(lastIndex, start)))
        }
        const token = match[0]
        const key = `${keyPrefix}-${idx++}`

        if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
            out.push(<strong key={key} className="font-semibold text-fg">{replaceEmojiShortcodes(token.slice(2, -2))}</strong>)
        } else if (token.startsWith("~~") && token.endsWith("~~") && token.length > 4) {
            out.push(<del key={key} className="line-through text-fg-muted">{replaceEmojiShortcodes(token.slice(2, -2))}</del>)
        } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
            out.push(<em key={key} className="italic">{replaceEmojiShortcodes(token.slice(1, -1))}</em>)
        } else if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
            out.push(
                <code key={key} className="bg-field border border-line/70 px-1.5 py-0.5 rounded text-xs font-mono text-fg">
                    {token.slice(1, -1)}
                </code>
            )
        } else if (token.startsWith("http://") || token.startsWith("https://")) {
            out.push(
                <a
                    key={key}
                    href={token}
                    onClick={(e) => handleLinkClick(e, token)}
                    className="text-brand-text hover:underline break-all cursor-pointer"
                >
                    {token}
                </a>
            )
        } else {
            out.push(token)
        }

        lastIndex = start + token.length
    }

    if (lastIndex < text.length) {
        out.push(replaceEmojiShortcodes(text.slice(lastIndex)))
    }

    return out
}

const FENCE_RE = /```(?:[a-zA-Z0-9_-]+)?\n([\s\S]*?)```/g

/** Render chat text safely with fenced code blocks, inline Markdown, and external links. */
export function renderMarkdown(content: string): ReactNode {
    const parts: ReactNode[] = []
    let last = 0
    let blockIdx = 0

    for (const match of content.matchAll(FENCE_RE)) {
        const start = match.index ?? 0
        if (start > last) {
            const plain = content.slice(last, start)
            parts.push(
                <span key={`p-${blockIdx}`} className="whitespace-pre-wrap">
                    {renderInline(plain, `i-${blockIdx}`)}
                </span>
            )
        }
        parts.push(
            <pre
                key={`c-${blockIdx}`}
                className="my-1.5 bg-base border border-line rounded-lg p-2.5 text-xs font-mono text-fg overflow-x-auto whitespace-pre"
            >
                <code>{match[1]}</code>
            </pre>
        )
        blockIdx++
        last = start + match[0].length
    }

    if (last < content.length) {
        parts.push(
            <span key={`p-${blockIdx}`} className="whitespace-pre-wrap">
                {renderInline(content.slice(last), `i-${blockIdx}`)}
            </span>
        )
    }

    return parts
}
