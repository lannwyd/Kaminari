import type { Metadata } from "next";
import { mergeChangelogWithReleases } from "@/lib/changelog";
import { getReleaseSnapshot } from "@/lib/releases";
import { DownloadsClientView } from "@/components/downloads/DownloadsClientView";

export const metadata: Metadata = {
  title: "Downloads",
  description:
    "Download Kaminari Desktop Client and Kaminari Server for Windows from official GitHub Releases.",
};

export const revalidate = 300;

export default async function DownloadsPage() {
  const snapshot = await getReleaseSnapshot();
  const changelog = mergeChangelogWithReleases(snapshot.releases);
  const latestChangelog = changelog[0] ?? null;

  return (
    <main className="relative flex-1 bg-[#0B061C]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-25 blur-[130px]"
        style={{ background: "radial-gradient(circle at 50% 0%, #873CFF, transparent 70%)" }}
      />
      <div className="relative">
        <DownloadsClientView
          initialSnapshot={snapshot}
          latestChangelog={latestChangelog}
        />
      </div>
    </main>
  );
}
