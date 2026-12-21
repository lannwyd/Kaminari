import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { AppInstallers, InstallerAsset } from "./releases";

export interface LocalInstallersResult {
  version: string | null;
  publishedAt: string | null;
  client: AppInstallers;
  server: AppInstallers;
  checksumFiles: Array<{ name: string; url: string; size: number }>;
}

const SERVER_ASSET_RE = /kaminari[-_.\s]+server/i;
const CHECKSUM_FILE_RE = /(sha256sums?|checksums?)\.(txt|sha256)$|\.(sha256|sha256sum)$/i;

export function getInstallerPublicUrl(filename: string): string {
  const base = process.env.INSTALLER_BASE_URL?.trim().replace(/\/+$/, "");
  const encoded = encodeURIComponent(filename);
  return base ? `${base}/${encoded}` : `/installers/${encoded}`;
}

function sha256File(absPath: string): string {
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(absPath, "r");
  const buf = Buffer.allocUnsafe(64 * 1024);
  try {
    let bytesRead = 0;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(bytesRead === buf.length ? buf : buf.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest("hex");
}

function pickByExt(
  files: InstallerAsset[],
  ext: ".exe" | ".msi",
  preferPattern: RegExp
): InstallerAsset | null {
  const matches = files.filter((f) => f.name.toLowerCase().endsWith(ext));
  if (matches.length === 0) return null;
  return matches.find((f) => preferPattern.test(f.name)) ?? matches[0] ?? null;
}

function normalizeManifestAsset(raw: Partial<InstallerAsset> | null | undefined): InstallerAsset | null {
  if (!raw?.name || typeof raw.size !== "number" || raw.size <= 0) return null;
  return {
    name: raw.name,
    url: getInstallerPublicUrl(raw.name),
    size: raw.size,
    sha256: typeof raw.sha256 === "string" && raw.sha256 ? raw.sha256 : null,
  };
}

export function scanInstallersDirectory(dirPath: string): LocalInstallersResult | null {
  if (!fs.existsSync(dirPath)) return null;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return null;
  }

  const allFiles = entries.filter((e) => e.isFile());
  const installerAssets: InstallerAsset[] = [];
  const checksumFiles: Array<{ name: string; url: string; size: number }> = [];

  for (const entry of allFiles) {
    const abs = path.join(dirPath, entry.name);
    const stat = fs.statSync(abs);
    if (stat.size <= 0) continue;

    if (/\.(exe|msi)$/i.test(entry.name)) {
      installerAssets.push({
        name: entry.name,
        url: getInstallerPublicUrl(entry.name),
        size: stat.size,
        sha256: sha256File(abs),
      });
    } else if (CHECKSUM_FILE_RE.test(entry.name)) {
      checksumFiles.push({
        name: entry.name,
        url: getInstallerPublicUrl(entry.name),
        size: stat.size,
      });
    }
  }

  if (installerAssets.length === 0) return null;

  const serverAssets = installerAssets.filter((a) => SERVER_ASSET_RE.test(a.name));
  const clientAssets = installerAssets.filter(
    (a) => /kaminari/i.test(a.name) && !SERVER_ASSET_RE.test(a.name)
  );

  // Extract semver from filename like Kaminari_0.2.0_x64-setup.exe when available
  const versionMatch = installerAssets
    .map((a) => a.name.match(/(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/)?.[1])
    .find(Boolean);

  return {
    version: versionMatch ?? null,
    publishedAt: null,
    client: {
      exe: pickByExt(clientAssets, ".exe", /-setup\.exe$/i),
      msi: pickByExt(clientAssets, ".msi", /_en-US\.msi$/i),
    },
    server: {
      exe: pickByExt(serverAssets, ".exe", /-setup\.exe$/i),
      msi: pickByExt(serverAssets, ".msi", /_en-US\.msi$/i),
    },
    checksumFiles,
  };
}

export function loadLocalInstallers(rootDir = process.cwd()): LocalInstallersResult | null {
  const manifestCandidates = [
    path.resolve(rootDir, "data/installers.json"),
    path.resolve(rootDir, "kaminari-web/data/installers.json"),
  ];

  for (const manifestPath of manifestCandidates) {
    try {
      if (!fs.existsSync(manifestPath)) continue;
      const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
        version?: string | null;
        publishedAt?: string | null;
        client?: { exe?: Partial<InstallerAsset> | null; msi?: Partial<InstallerAsset> | null };
        server?: { exe?: Partial<InstallerAsset> | null; msi?: Partial<InstallerAsset> | null };
        checksumFiles?: Array<{ name?: string; size?: number }>;
      };

      const client: AppInstallers = {
        exe: normalizeManifestAsset(parsed.client?.exe),
        msi: normalizeManifestAsset(parsed.client?.msi),
      };
      const server: AppInstallers = {
        exe: normalizeManifestAsset(parsed.server?.exe),
        msi: normalizeManifestAsset(parsed.server?.msi),
      };

      if (client.exe || client.msi || server.exe || server.msi) {
        const checksumFiles = Array.isArray(parsed.checksumFiles)
          ? parsed.checksumFiles
              .filter((c): c is { name: string; size: number } => Boolean(c?.name && typeof c.size === "number"))
              .map((c) => ({
                name: c.name,
                url: getInstallerPublicUrl(c.name),
                size: c.size,
              }))
          : [];

        return {
          version: typeof parsed.version === "string" && parsed.version.trim() ? parsed.version.trim().replace(/^v/i, "") : null,
          publishedAt: typeof parsed.publishedAt === "string" ? parsed.publishedAt : null,
          client,
          server,
          checksumFiles,
        };
      }
    } catch {
      // Fall back to directory scan
    }
  }

  const dirCandidates = [
    path.resolve(rootDir, "public/installers"),
    path.resolve(rootDir, "kaminari-web/public/installers"),
  ];
  for (const dirPath of dirCandidates) {
    const scanned = scanInstallersDirectory(dirPath);
    if (scanned) return scanned;
  }

  return null;
}
