import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..");
export const WEB_INSTALLERS_DIR = path.join(REPO_ROOT, "kaminari-web", "public", "installers");
export const WEB_MANIFEST_PATH = path.join(REPO_ROOT, "kaminari-web", "data", "installers.json");

// Vercel Hobby static asset limit per file is 100 MB
export const VERCEL_STATIC_MAX_BYTES = 100 * 1024 * 1024;

const SERVER_RE = /kaminari[-_.\s]+server/i;

function readVersion() {
    return fs.readFileSync(path.join(REPO_ROOT, "VERSION"), "utf8").trim().replace(/^v/i, "");
}

function sha256File(absPath) {
    const hash = crypto.createHash("sha256");
    hash.update(fs.readFileSync(absPath));
    return hash.digest("hex");
}

function findBundleFiles(dir) {
    if (!fs.existsSync(dir)) return [];
    const results = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...findBundleFiles(abs));
        } else if (entry.isFile() && /\.(exe|msi)$/i.test(entry.name)) {
            results.push(abs);
        }
    }
    return results;
}

function pickBest(files, ext, preferRe) {
    const matching = files.filter((f) => path.basename(f).toLowerCase().endsWith(ext));
    if (matching.length === 0) return null;
    return matching.find((f) => preferRe.test(path.basename(f))) ?? matching[0];
}

function stageFromDirectories(sourceDirs) {
    const discovered = sourceDirs.flatMap((d) => findBundleFiles(d));
    if (discovered.length === 0) {
        throw new Error(
            `No .exe or .msi installers found in:\n  - ${sourceDirs.join("\n  - ")}\nBuild Tauri installers first or pass --from <folder>.`
        );
    }

    const serverFiles = discovered.filter((f) => SERVER_RE.test(path.basename(f)));
    const clientFiles = discovered.filter(
        (f) => /kaminari/i.test(path.basename(f)) && !SERVER_RE.test(path.basename(f))
    );

    const selected = [
        pickBest(clientFiles, ".exe", /-setup\.exe$/i),
        pickBest(clientFiles, ".msi", /_en-US\.msi$/i),
        pickBest(serverFiles, ".exe", /-setup\.exe$/i),
        pickBest(serverFiles, ".msi", /_en-US\.msi$/i),
    ].filter(Boolean);

    if (selected.length === 0) {
        throw new Error("Could not match Kaminari or Kaminari Server installer filenames.");
    }

    for (const abs of selected) {
        const size = fs.statSync(abs).size;
        if (size > VERCEL_STATIC_MAX_BYTES) {
            throw new Error(
                `${path.basename(abs)} is ${(size / (1024 * 1024)).toFixed(1)} MB, exceeding Vercel Hobby's 100 MB static limit.`
            );
        }
    }

    fs.mkdirSync(WEB_INSTALLERS_DIR, { recursive: true });
    for (const existing of fs.readdirSync(WEB_INSTALLERS_DIR)) {
        if (/\.(exe|msi|txt|sha256)$/i.test(existing)) {
            fs.unlinkSync(path.join(WEB_INSTALLERS_DIR, existing));
        }
    }

    const version = readVersion();
    const manifestEntries = [];
    const checksumLines = [];

    for (const src of selected) {
        const name = path.basename(src);
        const dest = path.join(WEB_INSTALLERS_DIR, name);
        fs.copyFileSync(src, dest);
        const size = fs.statSync(dest).size;
        const sha256 = sha256File(dest);
        manifestEntries.push({ name, size, sha256 });
        checksumLines.push(`${sha256}  ${name}`);
    }

    const sumsName = "SHA256SUMS.txt";
    const sumsPath = path.join(WEB_INSTALLERS_DIR, sumsName);
    fs.writeFileSync(sumsPath, `${checksumLines.join("\n")}\n`, "utf8");
    const sumsSize = fs.statSync(sumsPath).size;

    const findEntry = (isServer, ext) =>
        manifestEntries.find(
            (e) => (isServer ? SERVER_RE.test(e.name) : !SERVER_RE.test(e.name)) && e.name.toLowerCase().endsWith(ext)
        ) ?? null;

    const manifest = {
        version,
        publishedAt: new Date().toISOString().slice(0, 10),
        client: {
            exe: findEntry(false, ".exe"),
            msi: findEntry(false, ".msi"),
        },
        server: {
            exe: findEntry(true, ".exe"),
            msi: findEntry(true, ".msi"),
        },
        checksumFiles: [{ name: sumsName, size: sumsSize }],
    };

    fs.mkdirSync(path.dirname(WEB_MANIFEST_PATH), { recursive: true });
    fs.writeFileSync(WEB_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

    console.log(`Staged ${manifestEntries.length} installer(s) for v${version} into kaminari-web/public/installers/:`);
    for (const item of manifestEntries) {
        console.log(`  - ${item.name} (${(item.size / (1024 * 1024)).toFixed(1)} MB) sha256=${item.sha256.slice(0, 12)}...`);
    }
}

function checkStaged() {
    if (!fs.existsSync(WEB_MANIFEST_PATH)) {
        console.log("No kaminari-web/data/installers.json staged yet.");
        return;
    }
    const manifest = JSON.parse(fs.readFileSync(WEB_MANIFEST_PATH, "utf8"));
    const items = [manifest.client?.exe, manifest.client?.msi, manifest.server?.exe, manifest.server?.msi].filter(Boolean);
    for (const item of items) {
        const abs = path.join(WEB_INSTALLERS_DIR, item.name);
        if (!fs.existsSync(abs)) {
            throw new Error(`Missing staged installer referenced in manifest: ${abs}`);
        }
        const size = fs.statSync(abs).size;
        if (size > VERCEL_STATIC_MAX_BYTES) {
            throw new Error(`${item.name} exceeds 100 MB Vercel Hobby static asset cap (${size} bytes).`);
        }
    }
    console.log(`Verified ${items.length} staged installer(s) in kaminari-web/public/installers/ (v${manifest.version}).`);
}

function main() {
    const args = process.argv.slice(2);
    if (args[0] === "--check") {
        checkStaged();
        return;
    }

    const fromIdx = args.indexOf("--from");
    if (fromIdx !== -1 && args[fromIdx + 1]) {
        stageFromDirectories([path.resolve(process.cwd(), args[fromIdx + 1])]);
        return;
    }

    stageFromDirectories([
        path.join(REPO_ROOT, "kaminari", "src-tauri", "target", "release", "bundle"),
        path.join(REPO_ROOT, "kaminari-host", "src-tauri", "target", "release", "bundle"),
    ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main();
}
