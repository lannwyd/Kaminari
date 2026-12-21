import { ArrowSquareOut, DownloadSimple } from "@phosphor-icons/react/ssr";
import type { InstallerAsset } from "@/lib/releases";
import { cn, formatBytes } from "@/lib/utils";
import { WindowsIcon } from "@/components/ui/WindowsIcon";

interface DownloadButtonProps {
  label: string;
  asset: InstallerAsset | null;
  releasesUrl: string;
  variant?: "primary" | "option";
  formatTag?: string;
}

export function DownloadButton({
  label,
  asset,
  releasesUrl,
  variant = "option",
  formatTag,
}: DownloadButtonProps) {
  const sizeLabel = formatBytes(asset?.size);

  if (!asset) {
    if (variant === "primary") {
      return (
        <a
          href={releasesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#30204F] bg-[#1A1038] px-5 py-3.5 text-sm font-semibold text-[#F5F0FF] transition-colors hover:border-[#873CFF]/60 hover:bg-[#23154B]"
        >
          <ArrowSquareOut weight="regular" className="h-4 w-4 text-[#A65BFF]" />
          <span>View Releases on GitHub</span>
        </a>
      );
    }

    return (
      <div className="flex items-center justify-between rounded-xl border border-[#30204F]/70 bg-[#0B061C]/60 px-4 py-3 text-xs text-[#A99CC7]/75">
        <span className="font-medium">{label}</span>
        <span className="font-mono text-[11px]">
          {formatTag ? `${formatTag} · pending release` : "Pending release"}
        </span>
      </div>
    );
  }

  if (variant === "primary") {
    return (
      <a
        href={asset.url}
        download={asset.name}
        className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#873CFF] px-5 py-3.5 text-sm font-semibold text-[#F5F0FF] shadow-[0_10px_26px_-10px_rgba(135,60,255,0.85)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9752FF]"
      >
        <WindowsIcon className="h-4 w-4" />
        <span>{label}</span>
        {sizeLabel && (
          <span className="rounded bg-[#0B061C]/35 px-1.5 py-0.5 font-mono text-[11px] text-[#F5F0FF]/90">
            {sizeLabel}
          </span>
        )}
      </a>
    );
  }

  return (
    <a
      href={asset.url}
      download={asset.name}
      className={cn(
        "group flex items-center justify-between rounded-xl border border-[#30204F] bg-[#0B061C]/80 px-4 py-3 text-xs transition-all duration-200",
        "hover:border-[#873CFF]/65 hover:bg-[#1A1038]"
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <DownloadSimple
          weight="duotone"
          className="h-4 w-4 shrink-0 text-[#A65BFF] transition-transform group-hover:translate-y-0.5"
        />
        <div className="min-w-0">
          <p className="font-medium text-[#F5F0FF]">{label}</p>
          <p className="truncate font-mono text-[11px] text-[#A99CC7]">{asset.name}</p>
        </div>
      </div>
      {sizeLabel && (
        <span className="ml-3 shrink-0 font-mono text-[11px] text-[#C9B7FF]">
          {sizeLabel}
        </span>
      )}
    </a>
  );
}
