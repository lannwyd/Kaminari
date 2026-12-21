import fs from "node:fs";
import path from "node:path";
import type { ParsedRelease } from "./releases";

export interface ChangelogSection {
  title: string;
  items: string[];
}

export interface ChangelogEntry {
  version: string;
  date: string | null;
  sections: ChangelogSection[];
  source: "changelog" | "github";
  release: ParsedRelease | null;
}

function readRawChangelog(): string {
  const candidates = [
    path.resolve(process.cwd(), "../CHANGELOG.md"),
    path.resolve(process.cwd(), "data/CHANGELOG.md"),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return fs.readFileSync(candidate, "utf8");
      }
    } catch {
      // Try fallback copy
    }
  }
  return "";
}

function cleanBulletMarkdown(text: string): string {
  return text.trim().replace(/^\-\s+/, "");
}

export function parseChangelogMarkdown(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");

  let currentEntry: ChangelogEntry | null = null;
  let currentSection: ChangelogSection | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const versionMatch = line.match(/^##\s+\[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?/);
    if (versionMatch) {
      const version = versionMatch[1]?.trim() ?? "";
      if (version.toLowerCase() === "unreleased") {
        currentEntry = null;
        currentSection = null;
        continue;
      }
      currentEntry = {
        version,
        date: versionMatch[2]?.trim() || null,
        sections: [],
        source: "changelog",
        release: null,
      };
      entries.push(currentEntry);
      currentSection = null;
      continue;
    }

    if (!currentEntry) continue;
    if (/^\[[^\]]+\]:\s*https?:\/\//.test(line)) break;

    const sectionMatch = line.match(/^###\s+(.+)$/);
    if (sectionMatch) {
      currentSection = { title: sectionMatch[1].trim(), items: [] };
      currentEntry.sections.push(currentSection);
      continue;
    }

    if (/^\s*-\s+/.test(rawLine) && currentSection) {
      const isNested = /^\s{2,}-\s+/.test(rawLine);
      const cleaned = cleanBulletMarkdown(rawLine);
      if (isNested && currentSection.items.length > 0) {
        currentSection.items[currentSection.items.length - 1] += ` ${cleaned}`;
      } else {
        currentSection.items.push(cleaned);
      }
    }
  }

  return entries;
}

function parseReleaseNotesToSections(body: string): ChangelogSection[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const sections: ChangelogSection[] = [];
  let current: ChangelogSection | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const hMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (hMatch) {
      current = { title: hMatch[1].trim(), items: [] };
      sections.push(current);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!current) {
        current = { title: "Release Notes", items: [] };
        sections.push(current);
      }
      current.items.push(line.replace(/^[-*]\s+/, ""));
    } else {
      if (!current) {
        current = { title: "Release Notes", items: [] };
        sections.push(current);
      }
      current.items.push(line);
    }
  }

  return sections.filter((s) => s.items.length > 0);
}

export function mergeChangelogWithReleases(liveReleases: ParsedRelease[]): ChangelogEntry[] {
  const baseEntries = parseChangelogMarkdown(readRawChangelog());
  const byVersion = new Map<string, ChangelogEntry>();

  for (const entry of baseEntries) {
    byVersion.set(entry.version.toLowerCase(), entry);
  }

  for (const rel of liveReleases) {
    const key = rel.version.toLowerCase();
    const existing = byVersion.get(key);
    if (existing) {
      existing.release = rel;
      if (!existing.date && rel.publishedAt) {
        existing.date = rel.publishedAt.slice(0, 10);
      }
    } else {
      byVersion.set(key, {
        version: rel.version,
        date: rel.publishedAt ? rel.publishedAt.slice(0, 10) : null,
        sections: rel.body ? parseReleaseNotesToSections(rel.body) : [],
        source: "github",
        release: rel,
      });
    }
  }

  const combined = [...byVersion.values()];
  combined.sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
  return combined;
}
