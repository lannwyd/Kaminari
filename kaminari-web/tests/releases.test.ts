import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { classifyRelease, extractBodySha256Map, normalizeTagVersion } from "../lib/releases";
import { getInstallerPublicUrl, loadLocalInstallers, scanInstallersDirectory } from "../lib/installers";
import { mergeChangelogWithReleases, parseChangelogMarkdown } from "../lib/changelog";
import { formatBytes, formatReleaseDate } from "../lib/utils";
import type { GitHubRelease } from "../lib/github";

describe("release classification and formatting", () => {
  const originalBaseUrl = process.env.INSTALLER_BASE_URL;

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env.INSTALLER_BASE_URL;
    } else {
      process.env.INSTALLER_BASE_URL = originalBaseUrl;
    }
  });

  it("normalizes release tags and formats sizes/dates cleanly", () => {
    expect(normalizeTagVersion("v0.2.0")).toBe("0.2.0");
    expect(normalizeTagVersion("0.3.0-rc.1")).toBe("0.3.0-rc.1");
    expect(formatBytes(1024 * 1024 * 18.4)).toBe("18.4 MB");
    expect(formatBytes(null)).toBeNull();
    expect(formatReleaseDate("2026-12-21T00:00:00Z")).toBe("Dec 21, 2026");
  });

  it("resolves direct website installers from local directory and manifest with SHA-256", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kaminari-dl-"));
    try {
      const publicDir = path.join(tmp, "public", "installers");
      fs.mkdirSync(publicDir, { recursive: true });
      fs.writeFileSync(path.join(publicDir, "Kaminari_0.2.0_x64-setup.exe"), "client-exe-bytes");
      fs.writeFileSync(path.join(publicDir, "Kaminari_0.2.0_x64_en-US.msi"), "client-msi-bytes");
      fs.writeFileSync(path.join(publicDir, "Kaminari.Server_0.2.0_x64-setup.exe"), "server-exe-bytes");
      fs.writeFileSync(path.join(publicDir, "Kaminari.Server_0.2.0_x64_en-US.msi"), "server-msi-bytes");
      fs.writeFileSync(path.join(publicDir, "SHA256SUMS.txt"), "deadbeef  Kaminari_0.2.0_x64-setup.exe\n");

      const scanned = scanInstallersDirectory(publicDir);
      expect(scanned).not.toBeNull();
      expect(scanned?.version).toBe("0.2.0");
      expect(scanned?.client.exe?.url).toBe("/installers/Kaminari_0.2.0_x64-setup.exe");
      expect(scanned?.client.exe?.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(scanned?.client.msi?.name).toBe("Kaminari_0.2.0_x64_en-US.msi");
      expect(scanned?.server.exe?.url).toBe("/installers/Kaminari.Server_0.2.0_x64-setup.exe");
      expect(scanned?.server.msi?.name).toBe("Kaminari.Server_0.2.0_x64_en-US.msi");
      expect(scanned?.checksumFiles[0]?.url).toBe("/installers/SHA256SUMS.txt");

      const viaLoader = loadLocalInstallers(tmp);
      expect(viaLoader?.client.exe?.name).toBe("Kaminari_0.2.0_x64-setup.exe");

      process.env.INSTALLER_BASE_URL = "https://cdn.example.com/kaminari/";
      expect(getInstallerPublicUrl("Kaminari_0.2.0_x64-setup.exe")).toBe(
        "https://cdn.example.com/kaminari/Kaminari_0.2.0_x64-setup.exe"
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("matches Kaminari Client and Kaminari Server Windows installers and digests", () => {
    const mockRelease: GitHubRelease = {
      id: 42,
      tag_name: "v0.2.0",
      name: "Kaminari v0.2.0",
      body: [
        "Release assets checksums:",
        `${"a".repeat(64)}  Kaminari_0.2.0_x64_en-US.msi`,
      ].join("\n"),
      draft: false,
      prerelease: false,
      created_at: "2026-12-21T00:00:00Z",
      published_at: "2026-12-21T00:15:00Z",
      html_url: "https://github.com/lannwyd/kaminari/releases/tag/v0.2.0",
      assets: [
        {
          id: 1,
          name: "Kaminari_0.2.0_x64-setup.exe",
          size: 24_500_000,
          browser_download_url: "https://example.com/Kaminari_0.2.0_x64-setup.exe",
          digest: `sha256:${"b".repeat(64)}`,
        },
        {
          id: 2,
          name: "Kaminari_0.2.0_x64_en-US.msi",
          size: 26_100_000,
          browser_download_url: "https://example.com/Kaminari_0.2.0_x64_en-US.msi",
        },
        {
          id: 3,
          name: "Kaminari.Server_0.2.0_x64-setup.exe",
          size: 38_200_000,
          browser_download_url: "https://example.com/Kaminari.Server_0.2.0_x64-setup.exe",
        },
        {
          id: 4,
          name: "Kaminari-Server_0.2.0_x64_en-US.msi",
          size: 40_100_000,
          browser_download_url: "https://example.com/Kaminari-Server_0.2.0_x64_en-US.msi",
        },
        {
          id: 5,
          name: "SHA256SUMS.txt",
          size: 512,
          browser_download_url: "https://example.com/SHA256SUMS.txt",
        },
      ],
    };

    const parsed = classifyRelease(mockRelease);
    expect(parsed.version).toBe("0.2.0");
    expect(parsed.client.exe?.name).toBe("Kaminari_0.2.0_x64-setup.exe");
    expect(parsed.client.exe?.sha256).toBe("b".repeat(64));
    expect(parsed.client.msi?.name).toBe("Kaminari_0.2.0_x64_en-US.msi");
    expect(parsed.client.msi?.sha256).toBe("a".repeat(64));
    expect(parsed.server.exe?.name).toBe("Kaminari.Server_0.2.0_x64-setup.exe");
    expect(parsed.server.msi?.name).toBe("Kaminari-Server_0.2.0_x64_en-US.msi");
    expect(parsed.checksumFiles).toHaveLength(1);
    expect(extractBodySha256Map(mockRelease.body).size).toBe(1);
  });

  it("parses CHANGELOG.md and merges newer live GitHub releases", () => {
    const sample = [
      "# Changelog",
      "## [Unreleased]",
      "## [0.2.0] - 2026-12-21",
      "### Added",
      "- Unified version tracking",
      "## [0.1.0] - 2026-12-20",
      "### Added",
      "- Initial release",
    ].join("\n");

    const parsed = parseChangelogMarkdown(sample);
    expect(parsed.map((p) => p.version)).toEqual(["0.2.0", "0.1.0"]);

    const merged = mergeChangelogWithReleases([
      {
        id: 99,
        tagName: "v0.3.0",
        version: "0.3.0",
        name: "Kaminari v0.3.0",
        publishedAt: "2026-12-25T12:00:00Z",
        prerelease: false,
        htmlUrl: "https://github.com/lannwyd/kaminari/releases/tag/v0.3.0",
        body: "### Added\n- Auto update feed",
        client: { exe: null, msi: null },
        server: { exe: null, msi: null },
        checksumFiles: [],
      },
    ]);

    expect(merged[0]?.version).toBe("0.3.0");
    expect(merged[0]?.source).toBe("github");
    expect(merged[0]?.release?.htmlUrl).toContain("v0.3.0");
  });
});
