"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Github, Hash, ShieldCheck, Video } from "lucide-react";
import { BoltLogo } from "@/components/ui/BoltLogo";
import { WindowsIcon } from "@/components/ui/WindowsIcon";
import { KaminariClientWindow } from "@/components/home/KaminariClientWindow";

interface HeroProps {
  version: string;
  repoUrl: string;
}

const HIGHLIGHTS = [
  { icon: Hash, label: "Servers & Channels" },
  { icon: Video, label: "Voice & Video" },
  { icon: ShieldCheck, label: "Your Data, Your Control" },
];

export function Hero({ version, repoUrl }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-32 sm:pb-24 lg:min-h-[calc(100vh-2rem)] lg:flex lg:items-center">
      {/* Subtle atmospheric dark-violet lighting & minimal geometric slash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div
          className="absolute -top-24 left-1/4 h-[460px] w-[640px] rounded-full opacity-20 blur-[140px]"
          style={{ background: "radial-gradient(circle, #873CFF 0%, transparent 70%)" }}
        />
        <div
          className="absolute top-1/3 right-[-8%] h-[420px] w-[420px] rounded-full opacity-20 blur-[130px]"
          style={{ background: "radial-gradient(circle, #A65BFF 0%, transparent 72%)" }}
        />
        <div className="bg-grain absolute inset-0" />
        {/* Restrained Japanese-inspired diagonal razor line */}
        <div className="absolute right-[18%] top-0 h-[130%] w-px origin-top rotate-[18deg] bg-gradient-to-b from-transparent via-[#30204F]/60 to-transparent" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left column — Main editorial content */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-6 flex flex-col items-start"
          >
            <span className="inline-flex items-center rounded-full border border-[#873CFF]/45 bg-[#120A2B]/90 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-[#C9B7FF]">
              FRIEND-HOSTED. ALWAYS TOGETHER.
            </span>

            <h1 className="mt-6 text-5xl sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-tight text-[#F5F0FF] leading-[0.98]">
              Kaminari
            </h1>

            <p className="mt-4 text-2xl sm:text-3xl font-semibold tracking-tight">
              <span className="text-[#C9B7FF]">Chat. Voice. </span>
              <span className="text-[#A65BFF]">Together.</span>
            </p>

            <p className="mt-5 max-w-xl text-base sm:text-[17px] leading-relaxed text-[#A99CC7]">
              A lightweight, friend-hosted communication platform built for you and your friends.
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
                <Github className="h-4 w-4 text-[#C9B7FF]" />
                View on GitHub
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#30204F]/70 pt-6">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-2 text-xs font-medium text-[#A99CC7]">
                    <Icon className="h-3.5 w-3.5 text-[#A65BFF]" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right column — Desktop client preview over standalone engraved bolt */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
            className="relative lg:col-span-6"
          >
            {/* Decorative standalone engraved lightning bolt backdrop with restrained violet glow */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-8 sm:-top-20 sm:-right-12 z-0 flex items-center justify-center"
            >
              <div
                className="absolute h-80 w-80 rounded-full opacity-35 blur-[75px]"
                style={{ background: "radial-gradient(circle, #873CFF 0%, transparent 70%)" }}
              />
              <BoltLogo
                decorative
                className="relative h-[340px] w-[240px] sm:h-[420px] sm:w-[300px] opacity-30 drop-shadow-[0_0_26px_rgba(135,60,255,0.45)]"
              />
            </motion.div>

            {/* Slightly tilted realistic Kaminari desktop client window */}
            <div className="relative z-10 transition-transform duration-500 lg:rotate-[-1.25deg] lg:hover:rotate-0">
              <KaminariClientWindow version={version} />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
