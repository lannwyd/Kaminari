import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..");
export const VERSION_FILE = path.join(REPO_ROOT, "VERSION");

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export const VERSION_TARGETS = [
    { path: "kaminari/package.json", kind: "json-pkg" },
    { path: "kaminari/package-lock.json", kind: "json-lock" },
    { path: "kaminari/src-tauri/tauri.conf.json", kind: "json-pkg" },
    { path: "kaminari/src-tauri/Cargo.toml", kind: "cargo-toml" },
    { path: "kaminari-host/package.json", kind: "json-pkg" },
    { path: "kaminari-host/package-lock.json", kind: "json-lock" },
    { path: "kaminari-host/src-tauri/tauri.conf.json", kind: "json-pkg" },
    { path: "kaminari-host/src-tauri/Cargo.toml", kind: "cargo-toml" },
    { path: "kaminari-server/package.json", kind: "json-pkg" },
    { path: "kaminari-server/package-lock.json", kind: "json-lock" },
    { path: "kaminari-web/package.json", kind: "json-pkg" },
    { path: "kaminari-web/package-lock.json", kind: "json-lock" },
];

export function parseSemver(raw) {
    const cleaned = String(raw).trim().replace(/^v/i, "");
    if (!SEMVER_RE.test(cleaned)) {
        throw new Error(`Invalid semantic version "${raw}". Expected X.Y.Z (e.g. 0.2.0).`);
    }
    return cleaned;
}

export function readVersionFile(repoRoot = REPO_ROOT) {
    const file = path.join(repoRoot, "VERSION");
    return parseSemver(fs.readFileSync(file, "utf8"));
}

function detectEol(text) {
    return text.includes("\r\n") ? "\r\n" : "\n";
}

function applyEol(text, eol, hadTrailingNewline) {
    const normalized = text.replace(/\r?\n/g, "\n").replace(/\n+$/, "");
    const joined = normalized.replace(/\n/g, eol);
    return hadTrailingNewline ? joined + eol : joined;
}

function readTargetVersions(raw, kind) {
    if (kind === "json-pkg") {
        const data = JSON.parse(raw);
        return [data.version ?? null];
    }
    if (kind === "json-lock") {
        const data = JSON.parse(raw);
        return [data.version ?? null, data.packages?.[""]?.version ?? null];
    }
    if (kind === "cargo-toml") {
        const match = raw.match(/(\[package\][\s\S]*?^version\s*=\s*")([^"]+)(")/m);
        return [match ? match[2] : null];
    }
    throw new Error(`Unknown target kind: ${kind}`);
}

function rewriteTargetVersion(raw, kind, nextVersion) {
    const eol = detectEol(raw);
    const hasTrailingNewline = raw.endsWith("\n");

    if (kind === "json-pkg") {
        const data = JSON.parse(raw);
        data.version = nextVersion;
        return applyEol(JSON.stringify(data, null, 2), eol, hasTrailingNewline);
    }

    if (kind === "json-lock") {
        const data = JSON.parse(raw);
        data.version = nextVersion;
        if (data.packages?.[""]) {
            data.packages[""].version = nextVersion;
        }
        return applyEol(JSON.stringify(data, null, 2), eol, hasTrailingNewline);
    }

    if (kind === "cargo-toml") {
        const re = /(\[package\][\s\S]*?^version\s*=\s*")([^"]+)(")/m;
        if (!re.test(raw)) {
            throw new Error("Could not locate [package] version field in Cargo.toml");
        }
        return raw.replace(re, `$1${nextVersion}$3`);
    }

    throw new Error(`Unknown target kind: ${kind}`);
}

export function checkVersions(repoRoot = REPO_ROOT) {
    const expected = readVersionFile(repoRoot);
    const mismatches = [];

    for (const target of VERSION_TARGETS) {
        const abs = path.join(repoRoot, target.path);
        const raw = fs.readFileSync(abs, "utf8");
        const found = readTargetVersions(raw, target.kind);
        if (found.some((v) => v !== expected)) {
            mismatches.push({
                path: target.path,
                expected,
                found: found.filter(Boolean).join(" / "),
            });
        }
    }

    return { expected, mismatches };
}

export function syncVersions(nextVersion, repoRoot = REPO_ROOT) {
    const version = parseSemver(nextVersion);
    fs.writeFileSync(path.join(repoRoot, "VERSION"), `${version}\n`, "utf8");

    const updated = [];
    for (const target of VERSION_TARGETS) {
        const abs = path.join(repoRoot, target.path);
        const raw = fs.readFileSync(abs, "utf8");
        const nextRaw = rewriteTargetVersion(raw, target.kind, version);
        if (nextRaw !== raw) {
            fs.writeFileSync(abs, nextRaw, "utf8");
            updated.push(target.path);
        }
    }

    const rootChangelog = path.join(repoRoot, "CHANGELOG.md");
    const webChangelog = path.join(repoRoot, "kaminari-web", "data", "CHANGELOG.md");
    if (fs.existsSync(rootChangelog) && fs.existsSync(path.dirname(webChangelog))) {
        const changelogRaw = fs.readFileSync(rootChangelog, "utf8");
        const currentWeb = fs.existsSync(webChangelog) ? fs.readFileSync(webChangelog, "utf8") : null;
        if (currentWeb !== changelogRaw) {
            fs.writeFileSync(webChangelog, changelogRaw, "utf8");
            updated.push("kaminari-web/data/CHANGELOG.md");
        }
    }

    return { version, updated };
}

function main() {
    const args = process.argv.slice(2);
    const cmd = args[0];

    if (!cmd || cmd === "--check") {
        const { expected, mismatches } = checkVersions();
        if (mismatches.length === 0) {
            console.log(`Kaminari version: v${expected} (all ${VERSION_TARGETS.length} manifests in sync)`);
            return;
        }
        console.error(`Version mismatch against VERSION (${expected}):`);
        for (const m of mismatches) {
            console.error(`  - ${m.path}: found ${m.found}, expected ${m.expected}`);
        }
        if (cmd === "--check") {
            process.exit(1);
        }
        return;
    }

    if (cmd === "--sync") {
        const current = readVersionFile();
        const { updated } = syncVersions(current);
        console.log(`Synced v${current} (${updated.length} file(s) updated).`);
        return;
    }

    if (cmd === "--help" || cmd === "-h") {
        console.log("Usage:");
        console.log("  node scripts/version.mjs           Show current version and sync status");
        console.log("  node scripts/version.mjs --check   Exit non-zero if any manifest differs from VERSION");
        console.log("  node scripts/version.mjs --sync    Propagate VERSION to all app/backend manifests");
        console.log("  node scripts/version.mjs <X.Y.Z>   Update VERSION and sync all manifests");
        return;
    }

    const { version, updated } = syncVersions(cmd);
    console.log(`Updated VERSION to v${version} (${updated.length} file(s) changed).`);
    console.log("Next steps:");
    console.log("  1. Update CHANGELOG.md for this release");
    console.log("  2. Refresh Cargo.lock via `cargo check` in kaminari/src-tauri and kaminari-host/src-tauri");
    console.log(`  3. Commit and tag: git tag -a v${version} -m "Release v${version}"`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main();
}
