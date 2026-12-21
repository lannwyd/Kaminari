import { describe, expect, it } from "vitest"
import {
    decodePlainHostBundle,
    decryptHostBundle,
    digestBundle,
    encryptHostBundle,
    generateHexSecret,
    getLockedBundle,
    isPlainHostBundle,
    mergeLockedConfig,
} from "../src/crypto"
import { packHostBundle, packPlainHostBundle, parseEnvFile } from "../scripts/pack-bundle.mjs"
import type { HostConfig } from "../src/types"

describe("group host bundle encryption & locked mode", () => {
    const sample: HostConfig = {
        databaseUrl: "postgresql://user:pass@ep-cool.neon.tech/kaminari?sslmode=require",
        directUrl: "postgresql://user:pass@ep-cool-direct.neon.tech/kaminari?sslmode=require",
        jwtSecret: "a".repeat(64),
        port: 3000,
        voiceMode: "local",
        cloudinaryCloudName: "demo",
        cloudinaryApiKey: "123",
        cloudinaryApiSecret: "456",
        serverDir: "D:\\local\\machine\\path",
    }

    it("generates 64-char hex secrets by default", () => {
        const s = generateHexSecret()
        expect(s).toMatch(/^[0-9a-f]{64}$/)
    })

    it("encrypts and decrypts cleanly while stripping machine-specific serverDir", async () => {
        const bundle = await encryptHostBundle(sample, "group-pass-99")
        expect(bundle.startsWith("kaminari-host-v1:")).toBe(true)

        const decoded = await decryptHostBundle(bundle, "group-pass-99")
        expect(decoded.databaseUrl).toBe(sample.databaseUrl)
        expect(decoded.jwtSecret).toBe(sample.jwtSecret)
        expect(decoded.cloudinaryCloudName).toBe("demo")
        expect(decoded.serverDir).toBeNull()
    })

    it("rejects wrong passphrase and malformed bundles", async () => {
        const bundle = await encryptHostBundle(sample, "correct-pass")
        await expect(decryptHostBundle(bundle, "wrong-pass")).rejects.toThrow("Wrong passphrase")
        await expect(decryptHostBundle("invalid-data", "correct-pass")).rejects.toThrow("Invalid bundle format")
    })

    it("packs bundles via CLI helper that decrypt identically and tracks digests", async () => {
        const parsedEnv = parseEnvFile(
            'DATABASE_URL="postgresql://n:p@ep.neon.tech/kaminari?sslmode=require"\n# comment\nJWT_SECRET=abc123\n'
        )
        expect(parsedEnv.DATABASE_URL).toBe("postgresql://n:p@ep.neon.tech/kaminari?sslmode=require")
        expect(parsedEnv.JWT_SECRET).toBe("abc123")

        const packed = await packHostBundle(sample, "strong-group-passphrase")
        const decoded = await decryptHostBundle(packed, "strong-group-passphrase")
        expect(decoded.databaseUrl).toBe(sample.databaseUrl)
        expect(decoded.jwtSecret).toBe(sample.jwtSecret)

        const digest = await digestBundle(packed)
        expect(digest).toMatch(/^[0-9a-f]{64}$/)
        expect(getLockedBundle(`  ${packed}  `)).toBe(packed)
        expect(getLockedBundle("   ")).toBeNull()

        const merged = mergeLockedConfig(
            decoded,
            { port: 3055, voiceMode: "cloud", livekitUrl: "wss://lk.example", serverDir: "C:\\srv" },
            digest
        )
        expect(merged.databaseUrl).toBe(sample.databaseUrl)
        expect(merged.port).toBe(3055)
        expect(merged.voiceMode).toBe("cloud")
        expect(merged.serverDir).toBe("C:\\srv")
        expect(merged.lockedBundleDigest).toBe(digest)
    })

    it("encodes and decodes password-free auto-unlock bundles", () => {
        const plain = packPlainHostBundle(sample)
        expect(isPlainHostBundle(plain)).toBe(true)
        expect(isPlainHostBundle("kaminari-host-v1:abc")).toBe(false)

        const decoded = decodePlainHostBundle(plain)
        expect(decoded.databaseUrl).toBe(sample.databaseUrl)
        expect(decoded.jwtSecret).toBe(sample.jwtSecret)
        expect(decoded.serverDir).toBeNull()
    })

    it("preserves LiveKit Cloud credentials in encrypted and plain bundles and migrates stale local prefs", async () => {
        const cloudSample: HostConfig = {
            ...sample,
            voiceMode: "cloud",
            livekitUrl: "wss://demo-project.livekit.cloud",
            livekitApiKey: "APIdemo123",
            livekitApiSecret: "SECRETdemo456",
        }

        const packedEncrypted = await packHostBundle(cloudSample, "strong-group-passphrase")
        const decodedEncrypted = await decryptHostBundle(packedEncrypted, "strong-group-passphrase")
        expect(decodedEncrypted.voiceMode).toBe("cloud")
        expect(decodedEncrypted.livekitUrl).toBe(cloudSample.livekitUrl)
        expect(decodedEncrypted.livekitApiKey).toBe(cloudSample.livekitApiKey)
        expect(decodedEncrypted.livekitApiSecret).toBe(cloudSample.livekitApiSecret)

        const packedPlain = packPlainHostBundle(cloudSample)
        const decodedPlain = decodePlainHostBundle(packedPlain)
        expect(decodedPlain.voiceMode).toBe("cloud")
        expect(decodedPlain.livekitUrl).toBe(cloudSample.livekitUrl)

        const digest = await digestBundle(packedEncrypted)
        const upgraded = mergeLockedConfig(
            decodedEncrypted,
            { port: 3000, voiceMode: "local", livekitUrl: "", livekitApiKey: "", livekitApiSecret: "" },
            digest
        )
        expect(upgraded.voiceMode).toBe("cloud")
        expect(upgraded.livekitUrl).toBe(cloudSample.livekitUrl)
        expect(upgraded.livekitApiKey).toBe(cloudSample.livekitApiKey)
        expect(upgraded.livekitApiSecret).toBe(cloudSample.livekitApiSecret)

        expect(() =>
            packPlainHostBundle({ ...cloudSample, livekitUrl: "ws://insecure.example" })
        ).toThrow("wss://")
    })
})
