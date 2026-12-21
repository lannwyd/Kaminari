"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { GithubLogo } from "@phosphor-icons/react/ssr";
import { BoltLogo } from "@/components/ui/BoltLogo";
import { WindowsIcon } from "@/components/ui/WindowsIcon";
import { KaminariClientWindow } from "@/components/home/KaminariClientWindow";

interface HeroProps {
  version: string;
  repoUrl: string;
}

export function Hero({ version, repoUrl }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-32 sm:pb-24 lg:min-h-[calc(100vh-2rem)] lg:flex lg:items-center">
      {/* Subtle atmospheric dark-violet lighting & minimal geometric slash */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute -top-24 left-1/4 h-[460px] w-[640px] rounded-full opacity-20 blur-[140px]"
          style={{ background: "radial-gradient(circle, #873CFF 0%, transparent 70%)" }}
        />
        <div
          className="absolute top-1/4 right-[-6%] h-[460px] w-[460px] rounded-full opacity-25 blur-[130px]"
          style={{ background: "radial-gradient(circle, #A65BFF 0%, transparent 72%)" }}
        />
        <div className="bg-grain absolute inset-0" />
        {/* Restrained Japanese-inspired diagonal hairline */}
        <div className="absolute right-[18%] top-0 h-[130%] w-px origin-top rotate-[18deg] bg-gradient-to-b from-transparent via-[#30204F]/60 to-transparent" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left column — Main editorial content */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-5 flex flex-col items-start"
          >
            <h1 className="text-5xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-tight text-[#F5F0FF] leading-[0.98]">
              Kaminari
            </h1>

            <p className="mt-4 text-2xl sm:text-3xl font-semibold tracking-tight">
              <span className="text-[#C9B7FF]">Chat. Voice. </span>
              <span className="text-[#A65BFF]">Together.</span>
            </p>

            <p className="mt-5 max-w-lg text-base sm:text-[17px] leading-relaxed text-[#A99CC7]">
              A lightweight, self-hosted communication platform built for you and your friends.
              Keep your servers, messages, and community — all in one place.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/downloads"
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#873CFF] px-6 py-3.5 text-sm font-semibold text-[#F5F0FF] shadow-[0_10px_28px_-10px_rgba(135,60,255,0.85)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9752FF]"
              >
                <WindowsIcon className="h-4 w-4" />
                Download for Windows
              </Link>

              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#30204F] bg-[#120A2B]/80 px-5 py-3.5 text-sm font-semibold text-[#F5F0FF] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#873CFF]/60 hover:bg-[#1A1038]"
              >
                <GithubLogo weight="regular" className="h-4 w-4 text-[#C9B7FF]" />
                View on GitHub
              </a>
            </div>
          </motion.div>

          {/* Right column — Visible glowing standalone bolt framing a level desktop client window */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
            className="relative lg:col-span-7 pt-10 sm:pt-14 lg:pt-16 lg:pr-14"
          >
            {/* Towering standalone engraved lightning bolt positioned cleanly in open top-right skyline */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-0 sm:-top-8 sm:right-2 lg:-top-10 lg:-right-4 z-0 flex items-center justify-center"
            >
              <div
                className="absolute h-80 w-80 sm:h-96 sm:w-96 rounded-full opacity-45 blur-[85px]"
                style={{ background: "radial-gradient(circle, #873CFF 0%, #A65BFF 35%, transparent 72%)" }}
              />
              <BoltLogo
                decorative
                className="relative h-[260px] w-[190px] sm:h-[360px] sm:w-[260px] lg:h-[430px] lg:w-[310px] opacity-65 drop-shadow-[0_0_32px_rgba(135,60,255,0.6)]"
              />
            </motion.div>

            {/* Straight architectural client preview window (no tilted rotation) */}
            <div className="relative z-10 transition-transform duration-300 hover:-translate-y-1">
              <KaminariClientWindow version={version} />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
