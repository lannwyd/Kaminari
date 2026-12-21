export interface EmojiEntry {
    emoji: string
    name: string
    shortcodes: string[]
    category: EmojiCategoryId
    keywords?: string[]
}

export type EmojiCategoryId = "faces" | "gestures" | "hearts" | "party" | "symbols"

export const EMOJI_CATEGORIES: { id: EmojiCategoryId; label: string; icon: string }[] = [
    { id: "faces", label: "Smileys", icon: "😀" },
    { id: "gestures", label: "People", icon: "👍" },
    { id: "hearts", label: "Hearts", icon: "❤️" },
    { id: "party", label: "Gaming & Fun", icon: "🎮" },
    { id: "symbols", label: "Symbols", icon: "⚡" },
]

export const EMOJI_LIST: EmojiEntry[] = [
    // Smileys
    { emoji: "😀", name: "Grinning Face", shortcodes: ["grinning"], category: "faces", keywords: ["happy", "smile"] },
    { emoji: "😄", name: "Grinning Face with Smiling Eyes", shortcodes: ["smile", "happy"], category: "faces" },
    { emoji: "😁", name: "Beaming Face", shortcodes: ["grin"], category: "faces" },
    { emoji: "😂", name: "Face with Tears of Joy", shortcodes: ["joy", "laugh"], category: "faces", keywords: ["lol", "haha"] },
    { emoji: "🤣", name: "Rolling on the Floor Laughing", shortcodes: ["rofl"], category: "faces", keywords: ["lol", "lmao"] },
    { emoji: "😊", name: "Smiling Face", shortcodes: ["blush"], category: "faces", keywords: ["warm", "nice"] },
    { emoji: "😉", name: "Winking Face", shortcodes: ["wink"], category: "faces" },
    { emoji: "😍", name: "Heart Eyes", shortcodes: ["heart_eyes"], category: "faces", keywords: ["love"] },
    { emoji: "🥰", name: "Smiling Face with Hearts", shortcodes: ["smiling_face_with_3_hearts"], category: "faces", keywords: ["love", "wholesome"] },
    { emoji: "😘", name: "Face Blowing a Kiss", shortcodes: ["kissing_heart"], category: "faces" },
    { emoji: "😎", name: "Smiling Face with Sunglasses", shortcodes: ["sunglasses", "cool"], category: "faces" },
    { emoji: "🤩", name: "Star-Struck", shortcodes: ["star_struck", "wow"], category: "faces" },
    { emoji: "🥳", name: "Partying Face", shortcodes: ["partying_face", "party"], category: "faces" },
    { emoji: "🤔", name: "Thinking Face", shortcodes: ["thinking", "hmm"], category: "faces" },
    { emoji: "🤨", name: "Face with Raised Eyebrow", shortcodes: ["raised_eyebrow", "sus"], category: "faces" },
    { emoji: "😐", name: "Neutral Face", shortcodes: ["neutral_face", "meh"], category: "faces" },
    { emoji: "😑", name: "Expressionless Face", shortcodes: ["expressionless", "bruh"], category: "faces" },
    { emoji: "😶", name: "Face Without Mouth", shortcodes: ["no_mouth"], category: "faces" },
    { emoji: "😏", name: "Smirking Face", shortcodes: ["smirk"], category: "faces" },
    { emoji: "🙄", name: "Face with Rolling Eyes", shortcodes: ["rolling_eyes"], category: "faces" },
    { emoji: "😬", name: "Grimacing Face", shortcodes: ["grimacing", "yikes"], category: "faces" },
    { emoji: "😮‍💨", name: "Face Exhaling", shortcodes: ["phew", "sigh"], category: "faces" },
    { emoji: "😴", name: "Sleeping Face", shortcodes: ["sleeping", "zzz"], category: "faces" },
    { emoji: "🤯", name: "Exploding Head", shortcodes: ["exploding_head", "mindblown"], category: "faces" },
    { emoji: "😳", name: "Flushed Face", shortcodes: ["flushed", "shy"], category: "faces" },
    { emoji: "🥺", name: "Pleading Face", shortcodes: ["pleading", "pls"], category: "faces" },
    { emoji: "🥹", name: "Face Holding Back Tears", shortcodes: ["holding_back_tears"], category: "faces" },
    { emoji: "😢", name: "Crying Face", shortcodes: ["cry", "sad"], category: "faces" },
    { emoji: "😭", name: "Loudly Crying Face", shortcodes: ["sob", "crying"], category: "faces" },
    { emoji: "😤", name: "Face with Steam from Nose", shortcodes: ["triumph", "huff"], category: "faces" },
    { emoji: "😡", name: "Enraged Face", shortcodes: ["rage", "angry"], category: "faces" },
    { emoji: "🤬", name: "Face with Symbols on Mouth", shortcodes: ["cursing", "mad"], category: "faces" },
    { emoji: "💀", name: "Skull", shortcodes: ["skull", "dead"], category: "faces", keywords: ["lmao", "ded"] },
    { emoji: "🤡", name: "Clown Face", shortcodes: ["clown"], category: "faces" },
    { emoji: "👻", name: "Ghost", shortcodes: ["ghost", "boo"], category: "faces" },
    { emoji: "👀", name: "Eyes", shortcodes: ["eyes", "look"], category: "faces" },
    { emoji: "🫡", name: "Saluting Face", shortcodes: ["salute", "o7"], category: "faces" },
    { emoji: "🫠", name: "Melting Face", shortcodes: ["melting_face", "melt"], category: "faces" },

    // Gestures & People
    { emoji: "👍", name: "Thumbs Up", shortcodes: ["thumbsup", "+1"], category: "gestures", keywords: ["yes", "approve", "good"] },
    { emoji: "👎", name: "Thumbs Down", shortcodes: ["thumbsdown", "-1"], category: "gestures", keywords: ["no", "dislike"] },
    { emoji: "👏", name: "Clapping Hands", shortcodes: ["clap", "gg"], category: "gestures" },
    { emoji: "🙌", name: "Raising Hands", shortcodes: ["raised_hands", "hooray"], category: "gestures" },
    { emoji: "🤝", name: "Handshake", shortcodes: ["handshake", "deal"], category: "gestures" },
    { emoji: "🙏", name: "Folded Hands", shortcodes: ["pray", "thanks"], category: "gestures", keywords: ["please"] },
    { emoji: "👌", name: "OK Hand", shortcodes: ["ok_hand", "ok"], category: "gestures" },
    { emoji: "✌️", name: "Victory Hand", shortcodes: ["v", "peace"], category: "gestures" },
    { emoji: "🤞", name: "Crossed Fingers", shortcodes: ["crossed_fingers", "luck"], category: "gestures" },
    { emoji: "🤙", name: "Call Me Hand", shortcodes: ["call_me"], category: "gestures" },
    { emoji: "👋", name: "Waving Hand", shortcodes: ["wave", "hi", "hello"], category: "gestures" },
    { emoji: "💪", name: "Flexed Biceps", shortcodes: ["muscle", "strong"], category: "gestures" },
    { emoji: "🫶", name: "Heart Hands", shortcodes: ["heart_hands"], category: "gestures" },
    { emoji: "🤦", name: "Person Facepalming", shortcodes: ["facepalm"], category: "gestures" },
    { emoji: "🤷", name: "Person Shrugging", shortcodes: ["shrug"], category: "gestures" },

    // Hearts
    { emoji: "❤️", name: "Red Heart", shortcodes: ["heart"], category: "hearts", keywords: ["love"] },
    { emoji: "💜", name: "Purple Heart", shortcodes: ["purple_heart"], category: "hearts", keywords: ["kaminari", "violet"] },
    { emoji: "💙", name: "Blue Heart", shortcodes: ["blue_heart"], category: "hearts" },
    { emoji: "💚", name: "Green Heart", shortcodes: ["green_heart"], category: "hearts" },
    { emoji: "🧡", name: "Orange Heart", shortcodes: ["orange_heart"], category: "hearts" },
    { emoji: "🖤", name: "Black Heart", shortcodes: ["black_heart"], category: "hearts" },
    { emoji: "🤍", name: "White Heart", shortcodes: ["white_heart"], category: "hearts" },
    { emoji: "💖", name: "Sparkling Heart", shortcodes: ["sparkling_heart"], category: "hearts" },
    { emoji: "❤️‍🔥", name: "Heart on Fire", shortcodes: ["heart_on_fire"], category: "hearts" },
    { emoji: "💔", name: "Broken Heart", shortcodes: ["broken_heart"], category: "hearts" },

    // Gaming & Fun
    { emoji: "🔥", name: "Fire", shortcodes: ["fire", "lit"], category: "party", keywords: ["hot", "flame"] },
    { emoji: "⚡", name: "High Voltage", shortcodes: ["zap", "lightning", "kaminari"], category: "party", keywords: ["bolt"] },
    { emoji: "🎉", name: "Party Popper", shortcodes: ["tada", "celebrate"], category: "party" },
    { emoji: "✨", name: "Sparkles", shortcodes: ["sparkles", "shiny"], category: "party" },
    { emoji: "🎮", name: "Video Game", shortcodes: ["video_game", "game"], category: "party" },
    { emoji: "🏆", name: "Trophy", shortcodes: ["trophy", "win"], category: "party" },
    { emoji: "🥇", name: "1st Place Medal", shortcodes: ["first_place"], category: "party" },
    { emoji: "🎯", name: "Bullseye", shortcodes: ["dart", "target"], category: "party" },
    { emoji: "🚀", name: "Rocket", shortcodes: ["rocket", "ship"], category: "party" },
    { emoji: "💎", name: "Gem Stone", shortcodes: ["gem", "diamond"], category: "party" },
    { emoji: "🎧", name: "Headphone", shortcodes: ["headphones", "voice"], category: "party" },
    { emoji: "🎤", name: "Microphone", shortcodes: ["microphone", "mic"], category: "party" },
    { emoji: "🎬", name: "Clapper Board", shortcodes: ["clapper", "clip"], category: "party" },
    { emoji: "🍿", name: "Popcorn", shortcodes: ["popcorn", "movie"], category: "party" },
    { emoji: "☕", name: "Hot Beverage", shortcodes: ["coffee"], category: "party" },
    { emoji: "🍕", name: "Pizza", shortcodes: ["pizza"], category: "party" },
    { emoji: "💯", name: "Hundred Points", shortcodes: ["100"], category: "party" },
    { emoji: "💥", name: "Collision", shortcodes: ["boom"], category: "party" },

    // Symbols
    { emoji: "✅", name: "Check Mark Button", shortcodes: ["white_check_mark", "check", "done"], category: "symbols" },
    { emoji: "❌", name: "Cross Mark", shortcodes: ["x", "cross"], category: "symbols" },
    { emoji: "⚠️", name: "Warning", shortcodes: ["warning", "alert"], category: "symbols" },
    { emoji: "❓", name: "Red Question Mark", shortcodes: ["question"], category: "symbols" },
    { emoji: "❗", name: "Red Exclamation Mark", shortcodes: ["exclamation"], category: "symbols" },
    { emoji: "💡", name: "Light Bulb", shortcodes: ["bulb", "idea"], category: "symbols" },
    { emoji: "🔔", name: "Bell", shortcodes: ["bell", "ping"], category: "symbols" },
    { emoji: "📌", name: "Pushpin", shortcodes: ["pushpin", "pin"], category: "symbols" },
    { emoji: "🔒", name: "Locked", shortcodes: ["lock"], category: "symbols" },
    { emoji: "🔗", name: "Link", shortcodes: ["link"], category: "symbols" },
    { emoji: "⭐", name: "Star", shortcodes: ["star"], category: "symbols" },
    { emoji: "🌙", name: "Crescent Moon", shortcodes: ["moon", "night"], category: "symbols" },
    { emoji: "☀️", name: "Sun", shortcodes: ["sun", "sunny"], category: "symbols" },
    { emoji: "⚙️", name: "Gear", shortcodes: ["gear", "settings"], category: "symbols" },
    { emoji: "💻", name: "Laptop", shortcodes: ["computer", "pc"], category: "symbols" },
    { emoji: "📡", name: "Satellite Antenna", shortcodes: ["satellite", "host"], category: "symbols" },
]

export const QUICK_REACTION_EMOJIS = ["👍", "❤️", "😂", "🔥", "👀", "🎉"]

const SHORTCODE_TO_EMOJI = new Map<string, string>()
for (const item of EMOJI_LIST) {
    for (const code of item.shortcodes) {
        SHORTCODE_TO_EMOJI.set(code.toLowerCase(), item.emoji)
    }
}

const SHORTCODE_RE = /:([a-zA-Z0-9_+-]+):/g

/** Convert `:shortcode:` tokens inside plain chat text (e.g. `:fire:` -> `🔥`). */
export function replaceEmojiShortcodes(text: string): string {
    return text.replace(SHORTCODE_RE, (full, code: string) => {
        return SHORTCODE_TO_EMOJI.get(code.toLowerCase()) ?? full
    })
}

/** Search emojis by name, shortcode, or keyword. */
export function searchEmojis(query: string, limit = EMOJI_LIST.length): EmojiEntry[] {
    const q = query.trim().toLowerCase().replace(/^:/, "")
    if (!q) return EMOJI_LIST.slice(0, limit)
    return EMOJI_LIST.filter((entry) => {
        if (entry.name.toLowerCase().includes(q)) return true
        if (entry.shortcodes.some((s) => s.toLowerCase().includes(q))) return true
        if (entry.keywords?.some((k) => k.toLowerCase().includes(q))) return true
        return false
    }).slice(0, limit)
}

const RECENT_EMOJIS_KEY = "kaminari_recent_emojis"
const MAX_RECENT = 16

/** Read recently used emojis from local storage. */
export function getRecentEmojis(): string[] {
    try {
        const raw = JSON.parse(localStorage.getItem(RECENT_EMOJIS_KEY) ?? "[]")
        if (!Array.isArray(raw)) return []
        return raw.filter((e): e is string => typeof e === "string" && e.length > 0).slice(0, MAX_RECENT)
    } catch {
        return []
    }
}

/** Record a picked emoji at the top of recent history. */
export function recordRecentEmoji(emoji: string): string[] {
    const next = [emoji, ...getRecentEmojis().filter((e) => e !== emoji)].slice(0, MAX_RECENT)
    try {
        localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next))
    } catch {
        // Ignore storage quota errors
    }
    return next
}
