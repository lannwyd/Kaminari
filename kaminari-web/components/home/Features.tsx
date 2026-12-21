"use client";

import { motion } from "framer-motion";
import { ChatsCircle, Crop, Hash, SpeakerHigh } from "@phosphor-icons/react/ssr";
import { LANDING_COPY } from "@/lib/landing-copy";

const FEATURE_ICONS = {
  servers: Hash,
  voice: SpeakerHigh,
  media: Crop,
  dms: ChatsCircle,
} as const;

export function Features() {
  const copy = LANDING_COPY.features;

  return (
    <section
      id="features"
      className="relative border-t border-[#30204F] bg-[#0B061C] py-20 sm:py-28 scroll-mt-16"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Editorial left column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-4"
          >
            <div className="lg:sticky lg:top-28">
              <div className="h-0.5 w-10 bg-[#873CFF]" />
              <h2 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F0FF] leading-tight">
                {copy.headingLead}{" "}
                <span className="text-[#A65BFF]">{copy.headingHighlight}</span>
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#A99CC7]">
                {copy.description}
              </p>
            </div>
          </motion.div>

          {/* 2x2 Feature grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {copy.cards.map((feature, index) => {
              const Icon = FEATURE_ICONS[feature.id];
              return (
                <motion.article
                  key={feature.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: index * 0.05, ease: "easeOut" }}
                  className="group rounded-xl border border-[#30204F] bg-[#120A2B] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#873CFF]/55 hover:bg-[#1A1038]/85"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#30204F] bg-[#1A1038] text-[#A65BFF] transition-colors group-hover:border-[#873CFF]/45">
                    <Icon weight="duotone" className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-[#F5F0FF]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A99CC7]">
                    {feature.description}
                  </p>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
