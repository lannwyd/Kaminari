"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { GithubLogo, List, X } from "@phosphor-icons/react/ssr";
import { BoltLogo } from "@/components/ui/BoltLogo";
import { cn } from "@/lib/utils";

interface NavbarProps {
  version: string;
  repoUrl: string;
}

const NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Downloads", href: "/downloads" },
  { label: "Documentation", href: "/docs" },
];

export function Navbar({ version, repoUrl }: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300 border-b",
        scrolled || mobileOpen
          ? "bg-[#0B061C]/90 backdrop-blur-md border-[#30204F]"
          : "bg-transparent border-[#30204F]/45"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[#F5F0FF] transition-opacity hover:opacity-90"
        >
          <BoltLogo className="h-7 w-7" />
          <span className="text-base font-bold tracking-tight">Kaminari</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "transition-colors duration-200",
                isActive(link.href)
                  ? "text-[#F5F0FF]"
                  : "text-[#A99CC7] hover:text-[#F5F0FF]"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Kaminari on GitHub"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#30204F] bg-[#120A2B]/80 text-[#A99CC7] transition-colors hover:border-[#873CFF]/60 hover:text-[#F5F0FF]"
          >
            <GithubLogo weight="regular" className="h-4 w-4" />
          </a>
          <Link
            href="/changelog"
            title="View release changelog"
            className="inline-flex items-center rounded-md border border-[#30204F] bg-[#120A2B]/90 px-2 py-1 font-mono text-xs text-[#C9B7FF] transition-colors hover:border-[#873CFF]/60 hover:text-[#F5F0FF]"
          >
            v{version}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#30204F] bg-[#120A2B]/90 text-[#F5F0FF]"
        >
          {mobileOpen ? <X weight="bold" className="h-4 w-4" /> : <List weight="bold" className="h-4 w-4" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden border-t border-[#30204F] bg-[#0B061C]/95 backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-4">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive(link.href)
                      ? "bg-[#1A1038] text-[#F5F0FF]"
                      : "text-[#A99CC7] hover:bg-[#120A2B] hover:text-[#F5F0FF]"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-[#30204F]/70 pt-3 px-1">
                <a
                  href={repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#A99CC7] hover:text-[#F5F0FF]"
                >
                  <GithubLogo weight="regular" className="h-4 w-4" />
                  GitHub Repository
                </a>
                <Link
                  href="/changelog"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md border border-[#30204F] bg-[#120A2B] px-2 py-0.5 font-mono text-xs text-[#C9B7FF]"
                >
                  v{version}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
