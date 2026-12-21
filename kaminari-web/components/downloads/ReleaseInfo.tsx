import Link from "next/link";
import { AlertCircle, CheckCircle2, FileText, Shield, Terminal } from "lucide-react";
import type { ChangelogEntry } from "@/lib/changelog";
import type { ParsedRelease } from "@/lib/releases";

interface ReleaseInfoProps {
  latestRelease: ParsedRelease | null;
  latestChangelog: ChangelogEntry | null;
  releasesUrl: string;
}

export function ReleaseInfo({
  latestRelease,
  latestChangelog,
  releasesUrl,
}: ReleaseInfoProps) {
  const checksumRows = [
    latestRelease?.client.exe,
    latestRelease?.client.msi,
    latestRelease?.server.exe,
    latestRelease?.server.msi,
  ]
    .filter((a): a is NonNullable<typeof a> => Boolean(a && a.sha256))
    .map((a) => ({ name: a.name, sha256: a.sha256! }));

  return (
    <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* System Requirements */}
      <section className="rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-[#F5F0FF]">
          <Terminal className="h-4 w-4 text-[#A65BFF]" />
          <h3 className="text-base font-semibold">System Requirements</h3>
        </div>
        <div className="mt-4 space-y-4 text-sm text-[#A99CC7]">
          <div>
            <p className="font-semibold text-[#F5F0FF]">Kaminari (Desktop Client)</p>
            <ul className="mt-1.5 space-y-1 list-disc pl-5 text-xs sm:text-sm">
              <li>Windows 10 / 11 (64-bit x64).</li>
              <li>An active host link (<code className="text-[#C9B7FF]">https://....trycloudflare.com</code>) from someone in your group.</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-[#F5F0FF]">Kaminari Server (Host Launcher)</p>
            <ul className="mt-1.5 space-y-1 list-disc pl-5 text-xs sm:text-sm">
              <li>Windows 10 / 11 (64-bit x64) with <strong>Node.js</strong> installed.</li>
              <li>Built-in one-click installer for <code className="text-[#C9B7FF]">cloudflared</code> and <code className="text-[#C9B7FF]">livekit-server</code> (no Docker required).</li>
              <li>Shared Neon PostgreSQL database (+ optional Cloudinary / LiveKit Cloud fallback for CGNAT).</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Installation & SmartScreen notice */}
      <section className="rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-[#F5F0FF]">
          <CheckCircle2 className="h-4 w-4 text-[#A65BFF]" />
          <h3 className="text-base font-semibold">Installation Instructions</h3>
        </div>
        <ol className="mt-4 space-y-2.5 list-decimal pl-5 text-xs sm:text-sm text-[#A99CC7] leading-relaxed">
          <li>
            Download the <code className="text-[#C9B7FF]">.exe</code> setup installer or{" "}
            <code className="text-[#C9B7FF]">.msi</code> package for the app you need.
          </li>
          <li>
            If Windows SmartScreen displays <em>&quot;Windows protected your PC&quot;</em> (installers
            are currently unsigned), click <strong className="text-[#F5F0FF]">More info</strong>,
            then <strong className="text-[#F5F0FF]">Run anyway</strong>.
          </li>
          <li>
            In <strong className="text-[#F5F0FF]">Kaminari</strong>, paste tonight&apos;s{" "}
            <code className="text-[#C9B7FF]">trycloudflare.com</code> link into{" "}
            <strong className="text-[#F5F0FF]">Server address</strong>, click{" "}
            <strong className="text-[#F5F0FF]">Test</strong>, and sign in.
          </li>
        </ol>
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#30204F]/70 pt-4 text-xs">
          <Link href="/docs#troubleshooting" className="text-[#C9B7FF] hover:text-[#F5F0FF]">
            Troubleshooting guide →
          </Link>
          <Link href="/docs#getting-started" className="text-[#A99CC7] hover:text-[#F5F0FF]">
            Full Getting Started docs
          </Link>
        </div>
      </section>

      {/* Release Notes */}
      <section className="rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#F5F0FF]">
            <FileText className="h-4 w-4 text-[#A65BFF]" />
            <h3 className="text-base font-semibold">Release Notes</h3>
          </div>
          <Link href="/changelog" className="text-xs text-[#C9B7FF] hover:text-[#F5F0FF]">
            Full changelog →
          </Link>
        </div>

        {latestRelease?.body ? (
          <div className="mt-4 whitespace-pre-wrap rounded-xl border border-[#30204F]/70 bg-[#0B061C]/70 p-4 text-xs leading-relaxed text-[#A99CC7]">
            {latestRelease.body}
          </div>
        ) : latestChangelog ? (
          <div className="mt-4 space-y-3 text-xs sm:text-sm text-[#A99CC7]">
            {latestChangelog.sections.slice(0, 2).map((sec) => (
              <div key={sec.title}>
                <p className="font-semibold text-[#F5F0FF]">{sec.title}</p>
                <ul className="mt-1 space-y-1 list-disc pl-5 text-xs">
                  {sec.items.slice(0, 3).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs sm:text-sm text-[#A99CC7]">
            View release history in the changelog.
          </p>
        )}
      </section>

      {/* SHA-256 Checksums */}
      <section className="rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-[#F5F0FF]">
          <Shield className="h-4 w-4 text-[#A65BFF]" />
          <h3 className="text-base font-semibold">SHA-256 Checksums</h3>
        </div>

        {checksumRows.length > 0 ? (
          <div className="mt-4 space-y-2.5">
            {checksumRows.map((row) => (
              <div
                key={row.name}
                className="rounded-xl border border-[#30204F]/70 bg-[#0B061C]/80 px-3.5 py-2.5 text-xs"
              >
                <p className="font-mono font-medium text-[#F5F0FF]">{row.name}</p>
                <p className="mt-1 break-all font-mono text-[11px] text-[#C9B7FF] select-all">
                  {row.sha256}
                </p>
              </div>
            ))}
          </div>
        ) : (latestRelease?.checksumFiles.length ?? 0) > 0 ? (
          <div className="mt-4 space-y-2">
            {latestRelease!.checksumFiles.map((file) => (
              <a
                key={file.name}
                href={file.url}
                download={file.name}
                className="flex items-center justify-between rounded-xl border border-[#30204F] bg-[#0B061C]/80 px-4 py-2.5 font-mono text-xs text-[#C9B7FF] hover:border-[#873CFF]/60 hover:text-[#F5F0FF]"
              >
                <span>{file.name}</span>
                <span>Download checksum file</span>
              </a>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#30204F]/70 bg-[#0B061C]/70 p-4 text-xs text-[#A99CC7] leading-relaxed">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A65BFF]" />
            <div>
              <p>
                SHA-256 verification hashes are displayed automatically when GitHub Release assets
                include a <code className="text-[#C9B7FF]">sha256</code> digest or checksum file.
              </p>
              <a
                href={releasesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-[#C9B7FF] hover:text-[#F5F0FF]"
              >
                Inspect releases on GitHub →
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
