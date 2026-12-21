import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, DownloadSimple } from "@phosphor-icons/react/ssr";
import { mergeChangelogWithReleases } from "@/lib/changelog";
import { getReleaseSnapshot } from "@/lib/releases";
import { cn, formatReleaseDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Chronological release history for Kaminari and Kaminari Server.",
};

export const revalidate = 300;

export default async function ChangelogPage() {
  const snapshot = await getReleaseSnapshot();
  const entries = mergeChangelogWithReleases(snapshot.releases);

  return (
    <main className="relative flex-1 bg-[#0B061C]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-20 blur-[130px]"
        style={{ background: "radial-gradient(circle at 75% 0%, #873CFF, transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-4xl px-5 pt-28 pb-20 sm:px-8 sm:pt-32 sm:pb-24">
        <div className="border-b border-[#30204F] pb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#A65BFF]">
              RELEASE HISTORY
            </span>
            <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F5F0FF]">
              Changelog
            </h1>
            <p className="mt-4 max-w-xl text-base text-[#A99CC7]">
              Release notes synced from the project changelog and live GitHub Releases.
            </p>
          </div>

          <a
            href={snapshot.config.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#30204F] bg-[#120A2B] px-4 py-2.5 text-xs font-semibold text-[#C9B7FF] transition-colors hover:border-[#873CFF]/60 hover:text-[#F5F0FF]"
          >
            <span>GitHub Releases</span>
            <ArrowUpRight weight="regular" className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-10 space-y-8">
          {entries.map((entry, idx) => {
            const isLatest = idx === 0;
            const formattedDate = formatReleaseDate(entry.date);
            const rel = entry.release;

            return (
              <article
                key={entry.version}
                className={cn(
                  "rounded-2xl border p-6 sm:p-8",
                  isLatest
                    ? "border-[#873CFF]/60 bg-[#120A2B] shadow-[0_18px_60px_-28px_rgba(135,60,255,0.45)]"
                    : "border-[#30204F] bg-[#120A2B]/80"
                )}
              >
                <div className="flex flex-col gap-4 border-b border-[#30204F]/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-mono text-2xl font-bold text-[#F5F0FF]">
                      v{entry.version}
                    </h2>
                    {isLatest && (
                      <span className="rounded-full border border-[#873CFF]/50 bg-[#873CFF]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C9B7FF]">
                        Latest Release
                      </span>
                    )}
                    {formattedDate && (
                      <span className="text-xs text-[#A99CC7]">{formattedDate}</span>
                    )}
                  </div>

                  {/* Only show download links on the latest release; older releases never show download buttons */}
                  {isLatest && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {rel ? (
                        <>
                          {rel.client.exe && (
                            <a
                              href={rel.client.exe.url}
                              download={rel.client.exe.name}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#873CFF] px-3 py-1.5 text-xs font-semibold text-[#F5F0FF] hover:bg-[#9752FF]"
                            >
                              <DownloadSimple weight="bold" className="h-3.5 w-3.5" />
                              <span>Client (.exe)</span>
                            </a>
                          )}
                          {rel.server.exe && (
                            <a
                              href={rel.server.exe.url}
                              download={rel.server.exe.name}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#30204F] bg-[#1A1038] px-3 py-1.5 text-xs font-semibold text-[#F5F0FF] hover:border-[#873CFF]/60"
                            >
                              <DownloadSimple weight="duotone" className="h-3.5 w-3.5 text-[#A65BFF]" />
                              <span>Server (.exe)</span>
                            </a>
                          )}
                          <a
                            href={rel.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#30204F] bg-[#0B061C] px-3 py-1.5 text-xs text-[#C9B7FF] hover:border-[#873CFF]/60"
                          >
                            <span>Release page</span>
                            <ArrowUpRight weight="regular" className="h-3.5 w-3.5" />
                          </a>
                        </>
                      ) : (
                        <Link
                          href="/downloads"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#30204F] bg-[#1A1038] px-3.5 py-1.5 text-xs font-medium text-[#C9B7FF] transition-colors hover:border-[#873CFF]/60 hover:text-[#F5F0FF]"
                        >
                          <DownloadSimple weight="duotone" className="h-3.5 w-3.5 text-[#A65BFF]" />
                          <span>Downloads</span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-5">
                  {entry.sections.map((section) => (
                    <div key={section.title}>
                      <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A65BFF]">
                        {section.title}
                      </h3>
                      <ul className="mt-2.5 space-y-2 list-disc pl-5 text-sm leading-relaxed text-[#A99CC7]">
                        {section.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
