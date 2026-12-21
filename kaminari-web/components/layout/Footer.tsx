import Link from "next/link";
import { GithubLogo } from "@phosphor-icons/react/ssr";
import { BoltLogo } from "@/components/ui/BoltLogo";

interface FooterProps {
  version: string;
  repoUrl: string;
}

export function Footer({ version, repoUrl }: FooterProps) {
  return (
    <footer className="border-t border-[#30204F] bg-[#0B061C]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[#F5F0FF]">
            <BoltLogo className="h-7 w-7" />
            <span className="text-base font-bold tracking-tight">Kaminari</span>
          </Link>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[#A99CC7]"
          >
            <Link href="/#features" className="transition-colors hover:text-[#F5F0FF]">
              Features
            </Link>
            <Link href="/#how-it-works" className="transition-colors hover:text-[#F5F0FF]">
              About
            </Link>
            <Link href="/downloads" className="transition-colors hover:text-[#F5F0FF]">
              Downloads
            </Link>
            <Link href="/docs" className="transition-colors hover:text-[#F5F0FF]">
              Documentation
            </Link>
          </nav>

          <div className="flex items-center gap-4 text-sm text-[#A99CC7]">
            <Link
              href="/changelog"
              className="rounded-md border border-[#30204F] bg-[#120A2B] px-2.5 py-1 font-mono text-xs text-[#C9B7FF] transition-colors hover:border-[#873CFF]/60 hover:text-[#F5F0FF]"
            >
              v{version}
            </Link>
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F5F0FF]"
            >
              <GithubLogo weight="regular" className="h-4 w-4" />
              <span>GitHub</span>
            </a>
          </div>
        </div>

        <div className="mt-10 border-t border-[#30204F]/60 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#A99CC7]">
          <p>© 2026 Kaminari. A self-hosted communication platform.</p>
          <div className="flex items-center gap-5">
            <Link href="/changelog" className="transition-colors hover:text-[#F5F0FF]">
              Release History
            </Link>
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#F5F0FF]"
            >
              Open Source
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
