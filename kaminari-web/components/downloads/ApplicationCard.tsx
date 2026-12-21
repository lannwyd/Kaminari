import Link from "next/link";
import { ArrowUpRight, HardDrives } from "@phosphor-icons/react/ssr";
import type { AppInstallers } from "@/lib/releases";
import { formatBytes } from "@/lib/utils";
import { BoltLogo } from "@/components/ui/BoltLogo";
import { DownloadButton } from "@/components/downloads/DownloadButton";

interface ApplicationCardProps {
  kind: "client" | "server";
  title: string;
  subtitle: string;
  description: string;
  version: string;
  compatibility: string;
  formats: string;
  installers: AppInstallers;
  primaryLabel: string;
  secondaryLink: { label: string; href: string };
  releasesUrl: string;
}

export function ApplicationCard({
  kind,
  title,
  subtitle,
  description,
  version,
  compatibility,
  formats,
  installers,
  primaryLabel,
  secondaryLink,
  releasesUrl,
}: ApplicationCardProps) {
  const primaryAsset = installers.exe ?? installers.msi;
  const availableSizes = [installers.exe?.size, installers.msi?.size]
    .filter((n): n is number => typeof n === "number" && n > 0)
    .map((n) => formatBytes(n))
    .filter(Boolean);

  return (
    <section className="flex flex-col rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-8 shadow-[0_18px_50px_-24px_rgba(7,3,18,0.8)]">
      {/* App Header with standalone engraved lightning bolt */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#30204F] bg-[#0B061C]">
            <BoltLogo className="h-9 w-9" />
            {kind === "server" && (
              <span
                title="Host Launcher"
                className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-md border border-[#30204F] bg-[#1A1038] text-[#A65BFF]"
              >
                <HardDrives weight="duotone" className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A65BFF]">
              {subtitle}
            </span>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-[#F5F0FF]">
              {title}
            </h2>
          </div>
        </div>

        <span className="shrink-0 rounded-md border border-[#30204F] bg-[#1A1038] px-2.5 py-1 font-mono text-xs text-[#C9B7FF]">
          v{version}
        </span>
      </div>

      <p className="mt-5 text-sm sm:text-base leading-relaxed text-[#A99CC7]">{description}</p>

      {/* Spec summary */}
      <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-[#30204F]/80 bg-[#0B061C]/70 p-4 text-xs">
        <div>
          <dt className="text-[#A99CC7]">Compatibility</dt>
          <dd className="mt-1 font-medium text-[#F5F0FF]">{compatibility}</dd>
        </div>
        <div>
          <dt className="text-[#A99CC7]">Installer Formats</dt>
          <dd className="mt-1 font-mono text-[#F5F0FF]">{formats}</dd>
        </div>
        <div>
          <dt className="text-[#A99CC7]">Latest Version</dt>
          <dd className="mt-1 font-mono text-[#C9B7FF]">v{version}</dd>
        </div>
        <div>
          <dt className="text-[#A99CC7]">File Size</dt>
          <dd className="mt-1 font-mono text-[#F5F0FF]">
            {availableSizes.length > 0 ? availableSizes.join(" / ") : "Available on release"}
          </dd>
        </div>
      </dl>

      {/* Download Buttons */}
      <div className="mt-6 space-y-3">
        <DownloadButton
          label={primaryLabel}
          asset={primaryAsset}
          releasesUrl={releasesUrl}
          variant="primary"
        />

        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <DownloadButton
            label="Windows Installer (.exe)"
            asset={installers.exe}
            releasesUrl={releasesUrl}
            formatTag=".exe"
          />
          <DownloadButton
            label="Windows Installer (.msi)"
            asset={installers.msi}
            releasesUrl={releasesUrl}
            formatTag=".msi"
          />
        </div>
      </div>

      <div className="mt-6 border-t border-[#30204F]/70 pt-4 flex items-center justify-between text-xs">
        <Link
          href={secondaryLink.href}
          className="inline-flex items-center gap-1.5 font-medium text-[#C9B7FF] transition-colors hover:text-[#F5F0FF]"
        >
          <span>{secondaryLink.label}</span>
          <ArrowUpRight weight="regular" className="h-3.5 w-3.5" />
        </Link>
        <a
          href={releasesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#A99CC7] transition-colors hover:text-[#F5F0FF]"
        >
          All release assets
        </a>
      </div>
    </section>
  );
}
