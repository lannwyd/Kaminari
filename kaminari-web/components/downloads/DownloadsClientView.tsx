"use client";

import { useState } from "react";
import { ArrowsClockwise, ArrowSquareOut, Warning } from "@phosphor-icons/react/ssr";
import type { ChangelogEntry } from "@/lib/changelog";
import type { ReleaseSnapshot } from "@/lib/releases";
import { formatReleaseDate } from "@/lib/utils";
import { ApplicationCard } from "@/components/downloads/ApplicationCard";
import { ReleaseInfo } from "@/components/downloads/ReleaseInfo";

interface DownloadsClientViewProps {
  initialSnapshot: ReleaseSnapshot;
  latestChangelog: ChangelogEntry | null;
}

export function DownloadsClientView({
  initialSnapshot,
  latestChangelog,
}: DownloadsClientViewProps) {
  const [snapshot, setSnapshot] = useState<ReleaseSnapshot>(initialSnapshot);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/releases", { cache: "no-store" });
      if (res.ok) {
        const next = (await res.json()) as ReleaseSnapshot;
        setSnapshot(next);
      }
    } catch {
      // Keep existing snapshot on client refresh failure
    } finally {
      setRefreshing(false);
    }
  };

  const releaseDateText = formatReleaseDate(
    snapshot.latestRelease?.publishedAt ?? latestChangelog?.date
  );
  const clientInstallers = snapshot.latestRelease?.client ?? { exe: null, msi: null };
  const serverInstallers = snapshot.latestRelease?.server ?? { exe: null, msi: null };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-28 pb-20 sm:px-8 sm:pt-32 sm:pb-24">
      {/* Intro Header */}
      <div className="flex flex-col gap-6 border-b border-[#30204F] pb-10 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#A65BFF]">
            WINDOWS DISTRIBUTION CENTER
          </span>
          <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F5F0FF]">
            Get Kaminari.
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#A99CC7]">
            Everything you need to connect with your community or host your own server.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#30204F] bg-[#120A2B] px-4 py-2.5 text-xs">
            <span className="text-[#A99CC7]">Version: </span>
            <span className="font-mono font-semibold text-[#C9B7FF]">
              v{snapshot.latestVersion}
            </span>
            {releaseDateText && (
              <span className="ml-2 border-l border-[#30204F] pl-2 text-[#A99CC7]">
                {releaseDateText}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-[#30204F] bg-[#120A2B] px-3.5 py-2.5 text-xs font-medium text-[#F5F0FF] transition-colors hover:border-[#873CFF]/60 hover:bg-[#1A1038] disabled:opacity-60 cursor-pointer"
          >
            <ArrowsClockwise
              weight="bold"
              className={`h-3.5 w-3.5 text-[#A65BFF] ${refreshing ? "animate-spin" : ""}`}
            />
            <span>{refreshing ? "Checking..." : "Refresh Releases"}</span>
          </button>
        </div>
      </div>

      {/* Explicit status notice when GitHub has no release yet or returns an API error */}
      {snapshot.status !== "ok" && (
        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#873CFF]/45 bg-[#1A1038]/80 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Warning weight="duotone" className="mt-0.5 h-5 w-5 shrink-0 text-[#A65BFF]" />
            <div className="text-sm">
              <p className="font-semibold text-[#F5F0FF]">
                {snapshot.status === "empty"
                  ? "Waiting for published GitHub release assets"
                  : "Unable to retrieve live GitHub Releases"}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#A99CC7]">
                {snapshot.errorMessage ||
                  "Direct installer downloads will populate here automatically as soon as the release is published on GitHub."}
              </p>
            </div>
          </div>

          <a
            href={snapshot.config.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#30204F] bg-[#0B061C] px-4 py-2.5 text-xs font-semibold text-[#F5F0FF] transition-colors hover:border-[#873CFF]/70"
          >
            <span>Open GitHub Releases</span>
            <ArrowSquareOut weight="regular" className="h-3.5 w-3.5 text-[#A65BFF]" />
          </a>
        </div>
      )}

      {/* Two Application Download Cards */}
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ApplicationCard
          kind="client"
          title="Kaminari"
          subtitle="Desktop Client"
          description="Your place to chat, connect, and spend time with your friends."
          version={snapshot.latestVersion}
          compatibility="Windows 10 / 11 (x64)"
          formats=".exe / .msi"
          installers={clientInstallers}
          primaryLabel="Download for Windows"
          secondaryLink={{ label: "View changelog", href: "/changelog" }}
          releasesUrl={snapshot.config.releasesUrl}
        />

        <ApplicationCard
          kind="server"
          title="Kaminari Server"
          subtitle="Host Launcher"
          description="Host your community from the fastest connection and let everyone stay synced."
          version={snapshot.latestVersion}
          compatibility="Windows 10 / 11 (x64)"
          formats=".exe / .msi"
          installers={serverInstallers}
          primaryLabel="Download Server"
          secondaryLink={{ label: "Read hosting documentation", href: "/docs#hosting" }}
          releasesUrl={snapshot.config.releasesUrl}
        />
      </div>

      {/* System Requirements, Installation, Notes, SHA-256 Checksums */}
      <ReleaseInfo
        latestRelease={snapshot.latestRelease}
        latestChangelog={latestChangelog}
        releasesUrl={snapshot.config.releasesUrl}
      />
    </div>
  );
}
