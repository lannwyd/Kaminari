import fs from "node:fs";
import path from "node:path";
import { fetchGitHubReleases, getRepoConfig, type GitHubAsset, type GitHubRelease, type RepoConfig } from "./github";
import { loadLocalInstallers } from "./installers";

export interface InstallerAsset {
  name: string;
  url: string;
  size: number;
  sha256: string | null;
}

export interface AppInstallers {
  exe: InstallerAsset | null;
  msi: InstallerAsset | null;
}

export interface ParsedRelease {
  id: number;
  tagName: string;
  version: string;
  name: string;
  publishedAt: string | null;
  prerelease: boolean;
  htmlUrl: string;
  body: string;
  client: AppInstallers;
  server: AppInstallers;
  checksumFiles: Array<{ name: string; url: string; size: number }>;
}

export interface ReleaseSnapshot {
  status: "ok" | "empty" | "error";
  source: "website" | "github" | "none";
  config: RepoConfig;
  fallbackVersion: string;
  latestVersion: string;
  isLiveRelease: boolean;
  latestRelease: ParsedRelease | null;
  releases: ParsedRelease[];
  errorMessage: string | null;
}

const SERVER_ASSET_RE = /kaminari[-_.\s]+server/i;
const CHECKSUM_FILE_RE = /(sha256sums?|checksums?)\.(txt|sha256)$|\.(sha256|sha256sum)$/i;
const SHA256_LINE_RE = /([a-f0-9]{64})\s+\*?([^\s\r\n]+)/gi;

export function readProjectVersion(): string {
  const candidates = [
    path.resolve(process.cwd(), "../VERSION"),
    path.resolve(process.cwd(), "VERSION"),
    path.resolve(process.cwd(), "package.json"),
  ];
  for (const candidate of candidates) {
    try {
      const raw = fs.readFileSync(candidate, "utf8").trim();
      if (candidate.endsWith(".json")) {
        const parsed = JSON.parse(raw) as { version?: string };
        if (parsed.version?.trim()) return parsed.version.trim().replace(/^v/i, "");
      } else if (raw) {
        return raw.replace(/^v/i, "");
      }
    } catch {
      // Try next path
    }
  }
  return "0.2.0";
}

export function normalizeTagVersion(tag: string): string {
  return tag.trim().replace(/^v/i, "");
}

export function extractBodySha256Map(body: string | null | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!body) return map;
  let match: RegExpExecArray | null;
  SHA256_LINE_RE.lastIndex = 0;
  while ((match = SHA256_LINE_RE.exec(body)) !== null) {
    const hash = match[1]?.toLowerCase();
    const filename = match[2]?.trim();
    if (hash && filename) {
      map.set(filename.toLowerCase(), hash);
    }
  }
  return map;
}

function toInstallerAsset(asset: GitHubAsset | undefined, bodyHashes: Map<string, string>): InstallerAsset | null {
  if (!asset) return null;
  const apiDigest =
    typeof asset.digest === "string" && asset.digest.startsWith("sha256:")
      ? asset.digest.slice("sha256:".length)
      : null;
  const bodyDigest = bodyHashes.get(asset.name.toLowerCase()) ?? null;

  return {
    name: asset.name,
    url: asset.browser_download_url,
    size: asset.size,
    sha256: apiDigest || bodyDigest,
  };
}

function pickInstaller(
  candidates: GitHubAsset[],
  ext: ".exe" | ".msi",
  preferPattern: RegExp
): GitHubAsset | undefined {
  const matchingExt = candidates.filter((a) => a.name.toLowerCase().endsWith(ext));
  if (matchingExt.length === 0) return undefined;
  return matchingExt.find((a) => preferPattern.test(a.name)) ?? matchingExt[0];
}

export function classifyRelease(release: GitHubRelease): ParsedRelease {
  const bodyHashes = extractBodySha256Map(release.body);
  const assets = Array.isArray(release.assets) ? release.assets : [];

  const serverAssets = assets.filter((a) => SERVER_ASSET_RE.test(a.name));
  const clientAssets = assets.filter(
    (a) => /kaminari/i.test(a.name) && !SERVER_ASSET_RE.test(a.name) && /\.(exe|msi)$/i.test(a.name)
  );
  const checksumFiles = assets
    .filter((a) => CHECKSUM_FILE_RE.test(a.name))
    .map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size }));

  return {
    id: release.id,
    tagName: release.tag_name,
    version: normalizeTagVersion(release.tag_name),
    name: release.name?.trim() || release.tag_name,
    publishedAt: release.published_at || release.created_at || null,
    prerelease: release.prerelease,
    htmlUrl: release.html_url,
    body: release.body?.trim() || "",
    client: {
      exe: toInstallerAsset(pickInstaller(clientAssets, ".exe", /-setup\.exe$/i), bodyHashes),
      msi: toInstallerAsset(pickInstaller(clientAssets, ".msi", /_en-US\.msi$/i), bodyHashes),
    },
    server: {
      exe: toInstallerAsset(pickInstaller(serverAssets, ".exe", /-setup\.exe$/i), bodyHashes),
      msi: toInstallerAsset(pickInstaller(serverAssets, ".msi", /_en-US\.msi$/i), bodyHashes),
    },
    checksumFiles,
  };
}

export async function getReleaseSnapshot(): Promise<ReleaseSnapshot> {
  const fallbackVersion = readProjectVersion();
  const config = getRepoConfig();
  const local = loadLocalInstallers();

  if (local) {
    const version = local.version || fallbackVersion;
    const localRelease: ParsedRelease = {
      id: 0,
      tagName: `v${version}`,
      version,
      name: `Kaminari v${version}`,
      publishedAt: local.publishedAt,
      prerelease: false,
      htmlUrl: "/downloads",
      body: "",
      client: local.client,
      server: local.server,
      checksumFiles: local.checksumFiles,
    };

    return {
      status: "ok",
      source: "website",
      config,
      fallbackVersion,
      latestVersion: version,
      isLiveRelease: true,
      latestRelease: localRelease,
      releases: [localRelease],
      errorMessage: null,
    };
  }

  // Fallback to GitHub Releases only if no static website installers exist yet
  const result = await fetchGitHubReleases();
  if (result.status !== "ok" || result.releases.length === 0) {
    return {
      status: "empty",
      source: "none",
      config,
      fallbackVersion,
      latestVersion: fallbackVersion,
      isLiveRelease: false,
      latestRelease: null,
      releases: [],
      errorMessage: "Windows installers have not been staged on the website yet.",
    };
  }

  const parsed = result.releases.map(classifyRelease);
  const stable = parsed.find((r) => !r.prerelease) ?? parsed[0] ?? null;

  return {
    status: "ok",
    source: "github",
    config,
    fallbackVersion,
    latestVersion: stable?.version || fallbackVersion,
    isLiveRelease: Boolean(stable),
    latestRelease: stable,
    releases: parsed,
    errorMessage: null,
  };
}
