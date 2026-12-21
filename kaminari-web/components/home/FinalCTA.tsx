"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { GithubLogo } from "@phosphor-icons/react/ssr";
import { BoltLogo } from "@/components/ui/BoltLogo";
import { WindowsIcon } from "@/components/ui/WindowsIcon";
import { LANDING_COPY } from "@/lib/landing-copy";

interface FinalCTAProps {
  repoUrl: string;
}

export function FinalCTA({ repoUrl }: FinalCTAProps) {
  const copy = LANDING_COPY.finalCta;

  return (
    <section className="relative overflow-hidden border-t border-[#30204F] bg-[#0B061C] py-24 sm:py-32">
      {/* Atmospheric violet clouds & subtle diagonal horizon */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute left-1/2 top-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[140px]"
          style={{
            background: "radial-gradient(circle, #873CFF 0%, #1A1038 55%, transparent 75%)",
          }}
        />
        <div className="bg-grain absolute inset-0" />
        <div className="absolute left-[14%] top-0 h-[130%] w-px rotate-[-16deg] bg-gradient-to-b from-transparent via-[#30204F]/55 to-transparent" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:px-8"
      >
        <div className="mb-7 flex items-center justify-center">
          <BoltLogo className="h-20 w-16 sm:h-24 sm:w-20" />
        </div>

        <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F5F0FF]">
          {copy.heading}
        </h2>

        <p className="mt-4 max-w-lg text-base sm:text-lg leading-relaxed text-[#A99CC7]">
          {copy.description}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/downloads"
            className="inline-flex items-center gap-2.5 rounded-xl bg-[#873CFF] px-7 py-3.5 text-sm font-semibold text-[#F5F0FF] shadow-[0_12px_30px_-10px_rgba(135,60,255,0.85)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9752FF]"
          >
            <WindowsIcon className="h-4 w-4" />
            {copy.primaryCta}
          </Link>

          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#30204F] bg-[#120A2B]/85 px-6 py-3.5 text-sm font-semibold text-[#F5F0FF] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#873CFF]/60 hover:bg-[#1A1038]"
          >
            <GithubLogo weight="regular" className="h-4 w-4 text-[#C9B7FF]" />
            {copy.secondaryCta}
          </a>
        </div>
      </motion.div>
    </section>
  );
}
