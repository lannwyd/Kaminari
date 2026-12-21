"use client";

import { motion } from "framer-motion";
import { Check, Database, HardDrives, Monitor } from "@phosphor-icons/react/ssr";

const NODES = [
  {
    icon: Monitor,
    title: "Kaminari Desktop Client",
    subtitle: "Desktop App",
    detail: "Installed by every member for messaging, direct messages, and voice rooms.",
  },
  {
    icon: HardDrives,
    title: "Kaminari Server",
    subtitle: "Host Launcher",
    detail: "Run by whoever in your group has the fastest, most reliable connection.",
  },
  {
    icon: Database,
    title: "Shared Persistent Storage",
    subtitle: "External Database & Media",
    detail: "A single shared store keeps accounts, servers, and chat history synced across hosts.",
  },
];

const POINTS = [
  "Best connection hosts.",
  "One shared persistent store.",
  "No permanently rented application server.",
];

export function HostingArchitecture() {
  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden border-t border-[#30204F] bg-[#120A2B] py-20 sm:py-28 scroll-mt-16"
    >
      {/* Subtle atmospheric ridge / landscape horizon inspired backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-x-0 bottom-0 h-80 opacity-45"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 100%, rgba(135, 60, 255, 0.22), transparent 72%)",
          }}
        />
        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-32 w-full opacity-25"
        >
          <path
            d="M0,180 C260,120 420,210 720,145 C1010,85 1210,170 1440,110 L1440,240 L0,240 Z"
            fill="#1A1038"
          />
          <path
            d="M0,205 C310,165 560,220 900,170 C1160,130 1320,185 1440,160 L1440,240 L0,240 Z"
            fill="#0B061C"
          />
        </svg>
        <div className="bg-grain absolute inset-0" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left column — Architecture diagram */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl border border-[#30204F] bg-[#0B061C]/90 p-6 sm:p-8">
              <div className="flex flex-col items-stretch">
                {NODES.map((node, index) => {
                  const Icon = node.icon;
                  return (
                    <div key={node.title} className="flex flex-col items-stretch">
                      <div className="flex items-start gap-4 rounded-xl border border-[#30204F] bg-[#1A1038]/80 px-5 py-4 transition-colors hover:border-[#873CFF]/50">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#30204F] bg-[#120A2B] text-[#A65BFF]">
                          <Icon weight="duotone" className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-semibold text-[#F5F0FF]">
                              {node.title}
                            </h3>
                            <span className="font-mono text-[11px] text-[#C9B7FF]">
                              {node.subtitle}
                            </span>
                          </div>
                          <p className="mt-1 text-xs sm:text-sm text-[#A99CC7] leading-relaxed">
                            {node.detail}
                          </p>
                        </div>
                      </div>

                      {index < NODES.length - 1 && (
                        <div className="flex flex-col items-center py-1" aria-hidden="true">
                          <div className="h-4 w-px bg-[#873CFF]/70" />
                          <div className="flex h-4 w-4 items-center justify-center rounded-full border border-[#873CFF]/50 bg-[#120A2B] text-[10px] text-[#C9B7FF]">
                            ↓
                          </div>
                          <div className="h-4 w-px bg-[#873CFF]/70" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 border-t border-[#30204F]/70 pt-4 text-xs text-[#A99CC7] leading-relaxed">
                Your group connects its own external storage — Kaminari never locks your history
                to a single host machine.
              </p>
            </div>
          </motion.div>

          {/* Right column — Explanation */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
            className="lg:col-span-6"
          >
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#A65BFF]">
              FLEXIBLE HOSTING
            </span>

            <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F0FF] leading-tight">
              Take turns hosting with{" "}
              <span className="text-[#A65BFF]">your friends.</span>
            </h2>

            <p className="mt-5 text-base leading-relaxed text-[#A99CC7]">
              Whoever has the fastest network and hardware can host the server from their own PC,
              while everyone keeps the same accounts, servers, channels, and chat history.
            </p>

            <ul className="mt-7 space-y-3.5">
              {POINTS.map((point) => (
                <li key={point} className="flex items-center gap-3 text-sm sm:text-base text-[#F5F0FF]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#873CFF]/45 bg-[#1A1038] text-[#A65BFF]">
                    <Check weight="bold" className="h-3.5 w-3.5" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
