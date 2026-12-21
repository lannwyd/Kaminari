import type { HostConfig } from "./types"

const BUNDLE_PREFIX = "kaminari-host-v1:"
export const PLAIN_BUNDLE_PREFIX = "kaminari-host-plain-v1:"
const ITERATIONS = 200_000

const toBase64 = (bytes: Uint8Array): string => {
    let bin = ""
    for (const b of bytes) bin += String.fromCharCode(b)
    return btoa(bin)
}

const fromBase64 = (b64: string): Uint8Array => {
    const bin = atob(b64)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
}

const deriveKey = async (passphrase: string, salt: Uint8Array, usage: KeyUsage[]) => {
    const enc = new TextEncoder()
    const baseKey = await crypto.subtle.importKey(
        "raw",
        enc.encode(passphrase),
        "PBKDF2",
        false,
        ["deriveKey"]
    )
    return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
        baseKey,
        { name: "AES-GCM", length: 256 },
        false,
        usage
    )
}

/** Generate a 64-char random hex secret for JWT signing. */
export function generateHexSecret(byteLen = 32): string {
    const bytes = crypto.getRandomValues(new Uint8Array(byteLen))
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

/** Read an embedded pre-locked host bundle injected at build time, if any. */
export function getLockedBundle(raw = import.meta.env?.VITE_LOCKED_HOST_BUNDLE): string | null {
    const trimmed = raw?.trim()
    return trimmed ? trimmed : null
}

/** Compute a SHA-256 hex digest of a bundle string to detect build updates. */
export async function digestBundle(bundle: string): Promise<string> {
    const bytes = new TextEncoder().encode(bundle.trim())
    const hash = await crypto.subtle.digest("SHA-256", bytes)
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("")
}

/** Merge freshly unlocked shared credentials while preserving local machine settings. */
export function mergeLockedConfig(
    decoded: HostConfig,
    localPrefs: Partial<HostConfig> | null,
    bundleDigest: string | null
): HostConfig {
    const bundleHasCloud =
        decoded.voiceMode === "cloud" &&
        Boolean(decoded.livekitUrl?.trim() && decoded.livekitApiKey?.trim() && decoded.livekitApiSecret?.trim())

    const useBundleVoice =
        bundleHasCloud &&
        (!localPrefs?.livekitUrl?.trim() || localPrefs?.voiceMode !== "cloud")

    return {
        ...decoded,
        port: localPrefs?.port && localPrefs.port > 0 ? localPrefs.port : decoded.port || 3000,
        voiceMode: useBundleVoice
            ? "cloud"
            : localPrefs?.voiceMode === "cloud" || localPrefs?.voiceMode === "local"
                ? localPrefs.voiceMode
                : decoded.voiceMode,
        livekitUrl: useBundleVoice
            ? (decoded.livekitUrl ?? "")
            : (localPrefs?.livekitUrl?.trim() ? localPrefs.livekitUrl : decoded.livekitUrl ?? ""),
        livekitApiKey: useBundleVoice
            ? (decoded.livekitApiKey ?? "")
            : (localPrefs?.livekitApiKey?.trim() ? localPrefs.livekitApiKey : decoded.livekitApiKey ?? ""),
        livekitApiSecret: useBundleVoice
            ? (decoded.livekitApiSecret ?? "")
            : (localPrefs?.livekitApiSecret?.trim() ? localPrefs.livekitApiSecret : decoded.livekitApiSecret ?? ""),
        serverDir: localPrefs?.serverDir ?? null,
        lockedBundleDigest: bundleDigest,
    }
}

/** Encrypt a shared group host configuration with AES-256-GCM + PBKDF2. */
export async function encryptHostBundle(config: HostConfig, passphrase: string): Promise<string> {
    if (passphrase.length < 4) {
        throw new Error("Passphrase must be at least 4 characters")
    }

    const shareable: HostConfig = {
        ...config,
        serverDir: null,
    }

    const salt = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const key = await deriveKey(passphrase, salt, ["encrypt"])

    const plaintext = new TextEncoder().encode(JSON.stringify(shareable))
    const ciphertext = new Uint8Array(
        await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext)
    )

    const payload = JSON.stringify({
        s: toBase64(salt),
        i: toBase64(iv),
        d: toBase64(ciphertext),
    })
    return `${BUNDLE_PREFIX}${toBase64(new TextEncoder().encode(payload))}`
}

/** Check whether a locked host bundle is password-free (`kaminari-host-plain-v1:...`). */
export function isPlainHostBundle(bundle: string | null | undefined): boolean {
    return Boolean(bundle && bundle.trim().startsWith(PLAIN_BUNDLE_PREFIX))
}

/** Decode a password-free shared host bundle into HostConfig. */
export function decodePlainHostBundle(bundle: string): HostConfig {
    const clean = bundle.trim()
    if (!clean.startsWith(PLAIN_BUNDLE_PREFIX)) {
        throw new Error("Invalid plain bundle format (expected kaminari-host-plain-v1:...)")
    }
    const rawJson = new TextDecoder().decode(fromBase64(clean.slice(PLAIN_BUNDLE_PREFIX.length)))
    const cfg = JSON.parse(rawJson) as HostConfig
    if (!cfg.databaseUrl || !cfg.jwtSecret) {
        throw new Error("Bundle is missing required credentials")
    }
    return {
        ...cfg,
        port: cfg.port || 3000,
        voiceMode:
            cfg.voiceMode === "cloud" || cfg.voiceMode === "local"
                ? cfg.voiceMode
                : cfg.livekitUrl && cfg.livekitApiKey && cfg.livekitApiSecret
                    ? "cloud"
                    : "cloud",
    }
}

/** Decrypt a shared group host bundle created by encryptHostBundle. */
export async function decryptHostBundle(bundle: string, passphrase: string): Promise<HostConfig> {
    const clean = bundle.trim()
    if (!clean.startsWith(BUNDLE_PREFIX)) {
        throw new Error("Invalid bundle format (expected kaminari-host-v1:...)")
    }

    const rawJson = new TextDecoder().decode(fromBase64(clean.slice(BUNDLE_PREFIX.length)))
    const parsed = JSON.parse(rawJson) as { s: string; i: string; d: string }
    const salt = fromBase64(parsed.s)
    const iv = fromBase64(parsed.i)
    const data = fromBase64(parsed.d)

    const key = await deriveKey(passphrase, salt, ["decrypt"])
    try {
        const plain = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: iv as BufferSource },
            key,
            data as BufferSource
        )
        const cfg = JSON.parse(new TextDecoder().decode(plain)) as HostConfig
        if (!cfg.databaseUrl || !cfg.jwtSecret) {
            throw new Error("Bundle is missing required credentials")
        }
        return {
            ...cfg,
            port: cfg.port || 3000,
            voiceMode:
                cfg.voiceMode === "cloud" || cfg.voiceMode === "local"
                    ? cfg.voiceMode
                    : "cloud",
        }
    } catch {
        throw new Error("Wrong passphrase or corrupted group bundle")
    }
}
