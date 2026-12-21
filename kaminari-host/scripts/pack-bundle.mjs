import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const BUNDLE_PREFIX = "kaminari-host-v1:";
const PLAIN_BUNDLE_PREFIX = "kaminari-host-plain-v1:";
const ITERATIONS = 200_000;

function resolveVoiceFields(config) {
    const livekitUrl = config.livekitUrl?.trim() || "";
    const livekitApiKey = config.livekitApiKey?.trim() || "";
    const livekitApiSecret = config.livekitApiSecret?.trim() || "";
    const hasCloudCreds = Boolean(livekitUrl && livekitApiKey && livekitApiSecret);
    const voiceMode =
        config.voiceMode === "local"
            ? "local"
            : config.voiceMode === "cloud" || hasCloudCreds
                ? "cloud"
                : "cloud";

    if (voiceMode === "cloud" && livekitUrl && !/^wss?:\/\/|^https:\/\//i.test(livekitUrl)) {
        throw new Error("LIVEKIT_URL must start with wss:// or https://");
    }
    if (voiceMode === "cloud" && livekitUrl && /^ws:\/\//i.test(livekitUrl)) {
        throw new Error("LIVEKIT_URL must use wss:// (encrypted) for LiveKit Cloud.");
    }

    return {
        voiceMode,
        livekitUrl: voiceMode === "cloud" ? livekitUrl : "",
        livekitApiKey: voiceMode === "cloud" ? livekitApiKey : "",
        livekitApiSecret: voiceMode === "cloud" ? livekitApiSecret : "",
    };
}

/** Encode a shared group host configuration without a passphrase (for private distribution only). */
export function packPlainHostBundle(config) {
    if (!config.databaseUrl?.trim()) {
        throw new Error("DATABASE_URL is required to pack a locked group bundle.");
    }
    if (!config.jwtSecret?.trim()) {
        throw new Error("JWT_SECRET is required to pack a locked group bundle.");
    }
    const voice = resolveVoiceFields(config);
    const shareable = {
        databaseUrl: config.databaseUrl.trim(),
        directUrl: config.directUrl?.trim() || null,
        jwtSecret: config.jwtSecret.trim(),
        port: Number(config.port) || 3000,
        voiceMode: voice.voiceMode,
        livekitUrl: voice.livekitUrl,
        livekitApiKey: voice.livekitApiKey,
        livekitApiSecret: voice.livekitApiSecret,
        cloudinaryCloudName: config.cloudinaryCloudName?.trim() || "",
        cloudinaryApiKey: config.cloudinaryApiKey?.trim() || "",
        cloudinaryApiSecret: config.cloudinaryApiSecret?.trim() || "",
        serverDir: null,
    };
    return `${PLAIN_BUNDLE_PREFIX}${Buffer.from(JSON.stringify(shareable), "utf8").toString("base64")}`;
}

/** Parse key=value pairs from a dotenv file without extra dependencies. */
export function parseEnvFile(content) {
    const out = {};
    for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eq = line.indexOf("=");
        if (eq <= 0) continue;
        const key = line.slice(0, eq).trim();
        let val = line.slice(eq + 1).trim();
        if (
            (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
            (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
        ) {
            val = val.slice(1, -1);
        }
        out[key] = val;
    }
    return out;
}

/** Generate a random lowercase hex secret using WebCrypto. */
export function generateHexSecret(byteLen = 32) {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(byteLen));
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Encrypt a shared group host configuration into kaminari-host-v1:... format. */
export async function packHostBundle(config, passphrase) {
    if (!config.databaseUrl?.trim()) {
        throw new Error("DATABASE_URL is required to pack a locked group bundle.");
    }
    if (!config.jwtSecret?.trim()) {
        throw new Error("JWT_SECRET is required to pack a locked group bundle.");
    }
    if (!passphrase || passphrase.length < 4) {
        throw new Error("Passphrase must be at least 4 characters.");
    }

    const voice = resolveVoiceFields(config);
    const shareable = {
        databaseUrl: config.databaseUrl.trim(),
        directUrl: config.directUrl?.trim() || null,
        jwtSecret: config.jwtSecret.trim(),
        port: Number(config.port) || 3000,
        voiceMode: voice.voiceMode,
        livekitUrl: voice.livekitUrl || null,
        livekitApiKey: voice.livekitApiKey || null,
        livekitApiSecret: voice.livekitApiSecret || null,
        cloudinaryCloudName: config.cloudinaryCloudName?.trim() || null,
        cloudinaryApiKey: config.cloudinaryApiKey?.trim() || null,
        cloudinaryApiSecret: config.cloudinaryApiSecret?.trim() || null,
        serverDir: null,
    };

    const enc = new TextEncoder();
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const baseKey = await globalThis.crypto.subtle.importKey(
        "raw",
        enc.encode(passphrase),
        "PBKDF2",
        false,
        ["deriveKey"]
    );
    const aesKey = await globalThis.crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
        baseKey,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"]
    );

    const plaintext = enc.encode(JSON.stringify(shareable));
    const ciphertext = new Uint8Array(
        await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plaintext)
    );

    const payload = JSON.stringify({
        s: Buffer.from(salt).toString("base64"),
        i: Buffer.from(iv).toString("base64"),
        d: Buffer.from(ciphertext).toString("base64"),
    });
    return `${BUNDLE_PREFIX}${Buffer.from(payload, "utf8").toString("base64")}`;
}

function parseCliArgs(argv) {
    const flags = {};
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (!arg.startsWith("--")) continue;
        const eq = arg.indexOf("=");
        if (eq !== -1) {
            flags[arg.slice(2, eq)] = arg.slice(eq + 1);
        } else {
            const next = argv[i + 1];
            if (next !== undefined && !next.startsWith("--")) {
                flags[arg.slice(2)] = next;
                i++;
            } else {
                flags[arg.slice(2)] = "true";
            }
        }
    }
    return flags;
}

function upsertEnvVar(existingContent, key, value) {
    const lines = existingContent ? existingContent.split(/\r?\n/) : [];
    let replaced = false;
    const updated = lines.map((line) => {
        if (line.trim().startsWith(`${key}=`)) {
            replaced = true;
            return `${key}="${value}"`;
        }
        return line;
    });
    if (!replaced) {
        if (updated.length > 0 && updated[updated.length - 1] === "") {
            updated.pop();
        }
        updated.push(`${key}="${value}"`);
    }
    return `${updated.join("\n").replace(/\n+$/, "")}\n`;
}

async function main() {
    const flags = parseCliArgs(process.argv.slice(2));
    if (flags.help === "true") {
        console.log(
            [
                "Usage: npm run bundle:pack -- [options]",
                "",
                "Options:",
                "  --env <path>           Path to server .env (default: ../kaminari-server/.env)",
                "  --out <path>           Output .env.local path (default: .env.local)",
                "  --passphrase <secret>  Group passphrase (or set KAMINARI_PASSPHRASE)",
                "  --no-passphrase        Encode bundle without a passphrase (private builds only)",
                "  --database-url <url>   Override DATABASE_URL",
                "  --direct-url <url>     Override DIRECT_URL",
                "  --jwt-secret <hex>     Override JWT_SECRET",
                "  --voice-mode <mode>    cloud (default) | local",
                "  --livekit-url <url>    Override LIVEKIT_URL (wss://...livekit.cloud)",
                "  --livekit-key <key>    Override LIVEKIT_API_KEY",
                "  --livekit-secret <s>   Override LIVEKIT_API_SECRET",
                "  --cloud-name <name>    Override CLOUDINARY_CLOUD_NAME",
                "  --api-key <key>        Override CLOUDINARY_API_KEY",
                "  --api-secret <secret>  Override CLOUDINARY_API_SECRET",
                "  --stdout-only          Print bundle without writing .env.local",
            ].join("\n")
        );
        return;
    }

    const scriptDir = path.dirname(fileURLToPath(import.meta.url));
    const hostRoot = path.resolve(scriptDir, "..");
    const envPath = path.resolve(hostRoot, flags.env ?? "../kaminari-server/.env");
    const outPath = path.resolve(hostRoot, flags.out ?? ".env.local");

    let fileEnv = {};
    if (fs.existsSync(envPath)) {
        fileEnv = parseEnvFile(fs.readFileSync(envPath, "utf8"));
    }

    let databaseUrl = flags["database-url"] ?? fileEnv.DATABASE_URL ?? "";
    let directUrl = flags["direct-url"] ?? fileEnv.DIRECT_URL ?? "";
    let jwtSecret = flags["jwt-secret"] ?? fileEnv.JWT_SECRET ?? "";
    const livekitUrl = flags["livekit-url"] ?? fileEnv.LIVEKIT_URL ?? "";
    const livekitApiKey = flags["livekit-key"] ?? fileEnv.LIVEKIT_API_KEY ?? "";
    const livekitApiSecret = flags["livekit-secret"] ?? fileEnv.LIVEKIT_API_SECRET ?? "";
    const voiceMode = flags["voice-mode"] === "local" ? "local" : "cloud";
    const cloudinaryCloudName = flags["cloud-name"] ?? fileEnv.CLOUDINARY_CLOUD_NAME ?? "";
    const cloudinaryApiKey = flags["api-key"] ?? fileEnv.CLOUDINARY_API_KEY ?? "";
    const cloudinaryApiSecret = flags["api-secret"] ?? fileEnv.CLOUDINARY_API_SECRET ?? "";
    let passphrase = flags.passphrase ?? process.env.KAMINARI_PASSPHRASE ?? "";
    const noPassphrase = flags["no-passphrase"] === "true";

    const needsPrompt = !databaseUrl.trim() || (!noPassphrase && !passphrase.trim());
    let rl = null;
    if (needsPrompt && process.stdin.isTTY) {
        rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    }

    try {
        if (rl) {
            const dbPrompt = databaseUrl
                ? `Neon DATABASE_URL [press Enter to use value from ${path.basename(envPath)}]: `
                : "Neon DATABASE_URL (postgresql://...?sslmode=require): ";
            const enteredDb = (await rl.question(dbPrompt)).trim();
            if (enteredDb) databaseUrl = enteredDb;

            if (!directUrl && !flags["direct-url"]) {
                const enteredDirect = (await rl.question("Optional DIRECT_URL [Enter to skip]: ")).trim();
                if (enteredDirect) directUrl = enteredDirect;
            }
            if (!noPassphrase && !passphrase) {
                passphrase = (
                    await rl.question("Group Passphrase (recommend 10+ chars for distributed builds): ")
                ).trim();
            }
        }
    } finally {
        rl?.close();
    }

    if (!jwtSecret.trim()) {
        jwtSecret = generateHexSecret();
        console.log("[bundle:pack] Generated a fresh 64-char JWT_SECRET.");
    }

    if (/localhost|127\.0\.0\.1/i.test(databaseUrl)) {
        console.warn("[bundle:pack] Warning: DATABASE_URL points to localhost instead of a shared cloud Postgres (e.g. Neon).");
    }
    if (!noPassphrase && passphrase.length < 8) {
        console.warn("[bundle:pack] Note: Short passphrases are easier to brute-force if the installer binary is shared widely.");
    }

    const bundlePayload = {
        databaseUrl,
        directUrl: directUrl || null,
        jwtSecret,
        voiceMode,
        livekitUrl: livekitUrl || null,
        livekitApiKey: livekitApiKey || null,
        livekitApiSecret: livekitApiSecret || null,
        cloudinaryCloudName: cloudinaryCloudName || null,
        cloudinaryApiKey: cloudinaryApiKey || null,
        cloudinaryApiSecret: cloudinaryApiSecret || null,
    };
    const bundle = noPassphrase
        ? packPlainHostBundle(bundlePayload)
        : await packHostBundle(bundlePayload, passphrase);

    if (flags["stdout-only"] !== "true") {
        const existing = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
        fs.writeFileSync(outPath, upsertEnvVar(existing, "VITE_LOCKED_HOST_BUNDLE", bundle), "utf8");
        console.log(`[bundle:pack] Wrote gitignored ${path.relative(hostRoot, outPath)} with VITE_LOCKED_HOST_BUNDLE.`);
    }

    console.log("\nEncrypted bundle for GitHub Repository Secret KAMINARI_HOST_BUNDLE:");
    console.log(bundle);
}

const isEntrypoint =
    process.argv[1] &&
    path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
    main().catch((err) => {
        console.error(`[bundle:pack] ${err?.message ?? err}`);
        process.exit(1);
    });
}
