"use client";

import {
  GearSix,
  Hash,
  Headphones,
  ImageSquare,
  MagnifyingGlass,
  Microphone,
  PaperPlaneRight,
  PhoneDisconnect,
  Plus,
  SpeakerHigh,
  Users,
} from "@phosphor-icons/react/ssr";
import { BoltLogo } from "@/components/ui/BoltLogo";

interface KaminariClientWindowProps {
  version: string;
}

/**
 * Architectural preview of the Kaminari desktop client window
 * styled with the actual desktop app palette (#0E0D16, #151421, #6650E6, #3DDC97).
 */
export function KaminariClientWindow({ version }: KaminariClientWindowProps) {
  return (
    <div className="relative rounded-2xl border border-[#30204F] bg-[#0E0D16] shadow-[0_32px_90px_-24px_rgba(7,3,18,0.95),0_0_55px_-20px_rgba(135,60,255,0.28)] overflow-hidden text-left select-none">
      {/* Subtle Windows title bar */}
      <div className="flex h-8 items-center justify-between border-b border-[#2E2A47] bg-[#0B061C] px-3.5 text-[11px] text-[#8A85A8]">
        <div className="flex items-center gap-2">
          <BoltLogo className="h-3.5 w-3.5" decorative />
          <span className="font-medium text-[#EDEBFA]">Kaminari</span>
          <span className="font-mono text-[10px] text-[#8A85A8]">v{version}</span>
        </div>
        <div className="flex items-center gap-2 text-[#8A85A8]" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full border border-[#30204F] bg-[#151421]" />
          <span className="h-2.5 w-2.5 rounded-full border border-[#30204F] bg-[#151421]" />
          <span className="h-2.5 w-2.5 rounded-full border border-[#30204F] bg-[#151421]" />
        </div>
      </div>

      {/* Desktop workspace grid */}
      <div className="relative flex h-[380px] sm:h-[420px] bg-[#0E0D16] text-[#B4B0CF]">
        {/* Server rail */}
        <div className="flex w-[52px] shrink-0 flex-col items-center gap-2.5 border-r border-[#2E2A47] bg-[#0E0D16] py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2E2A47] bg-[#151421]">
            <BoltLogo className="h-5 w-5" decorative />
          </div>
          <div className="h-px w-6 bg-[#2E2A47]" />
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#6650E6] text-white text-xs font-bold shadow-sm">
            <span className="absolute -left-[9px] h-5 w-1 rounded-r-full bg-[#EDEBFA]" />
            LN
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#2E2A47] bg-[#151421] text-xs font-semibold text-[#B4B0CF]">
            SH
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-dashed border-[#2E2A47] text-[#8A85A8]">
            <Plus weight="bold" className="h-4 w-4" />
          </div>
        </div>

        {/* Channel sidebar + MiniProfile */}
        <div className="hidden sm:flex w-44 shrink-0 flex-col border-r border-[#2E2A47] bg-[#12111D]">
          <div className="flex h-11 items-center justify-between border-b border-[#2E2A47] px-3">
            <span className="truncate text-xs font-semibold text-[#EDEBFA]">Late Night</span>
            <span className="rounded bg-[#272050] px-1.5 py-0.5 font-mono text-[9px] text-[#9B8CFF]">
              LIVE
            </span>
          </div>

          <div className="flex-1 overflow-hidden px-2 py-3 space-y-4 text-xs">
            <div>
              <p className="mb-1.5 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8A85A8]">
                Text Channels
              </p>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 rounded-md bg-[#221F38] px-2 py-1.5 font-medium text-[#EDEBFA]">
                  <Hash weight="bold" className="h-3.5 w-3.5 text-[#9B8CFF]" />
                  <span>general</span>
                </div>
                <div className="flex items-center justify-between rounded-md px-2 py-1.5 text-[#8A85A8]">
                  <span className="flex items-center gap-2">
                    <Hash weight="bold" className="h-3.5 w-3.5" />
                    <span>clips</span>
                  </span>
                  <span className="rounded-full bg-[#6650E6] px-1.5 text-[9px] font-semibold text-white">
                    2
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[#8A85A8]">
                  <Hash weight="bold" className="h-3.5 w-3.5" />
                  <span>watch-party</span>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-1.5 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8A85A8]">
                Voice Channels
              </p>
              <div className="space-y-1">
                <div className="flex items-center gap-2 rounded-md bg-[#272050]/70 px-2 py-1.5 text-[#EDEBFA]">
                  <SpeakerHigh weight="duotone" className="h-3.5 w-3.5 text-[#3DDC97]" />
                  <span>General Voice</span>
                </div>
                <div className="ml-4 space-y-1.5 pt-0.5 text-[11px] text-[#B4B0CF]">
                  <div className="flex items-center gap-2">
                    <span className="relative h-4 w-4 rounded-full bg-[#6650E6] text-[9px] font-bold text-white flex items-center justify-center">
                      R
                      <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#3DDC97] ring-1 ring-[#12111D]" />
                    </span>
                    <span>Ren</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="relative h-4 w-4 rounded-full bg-[#382C7A] text-[9px] font-bold text-[#C9B7FF] flex items-center justify-center">
                      S
                      <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#3DDC97] ring-1 ring-[#12111D]" />
                    </span>
                    <span>Sora</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MiniProfile */}
          <div className="flex items-center justify-between border-t border-[#2E2A47] bg-[#0E0D16]/90 px-2.5 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6650E6] text-[11px] font-bold text-white">
                R
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-[#3DDC97] ring-2 ring-[#0E0D16]" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-[#EDEBFA]">Ren</p>
                <p className="text-[10px] text-[#3DDC97]">Online</p>
              </div>
            </div>
            <GearSix weight="regular" className="h-3.5 w-3.5 text-[#8A85A8]" />
          </div>
        </div>

        {/* Main ChatArea */}
        <div className="relative flex flex-1 flex-col bg-[#151421] min-w-0">
          {/* Channel Header */}
          <div className="flex h-11 items-center justify-between border-b border-[#2E2A47] px-4 shrink-0">
            <div className="flex items-center gap-2">
              <Hash weight="bold" className="h-4 w-4 text-[#8A85A8]" />
              <span className="text-xs font-semibold text-[#EDEBFA]">general</span>
            </div>
            <div className="flex items-center gap-3 text-[#8A85A8]">
              <MagnifyingGlass weight="regular" className="h-3.5 w-3.5" />
              <Users weight="regular" className="h-3.5 w-3.5 text-[#EDEBFA]" />
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-hidden px-4 py-3 space-y-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#2E2A47]" />
              <span className="text-[10px] font-medium text-[#8A85A8]">Today</span>
              <div className="h-px flex-1 bg-[#2E2A47]" />
            </div>

            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#382C7A] text-[11px] font-bold text-[#C9B7FF]">
                S
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-[#EDEBFA]">Sora</span>
                  <span className="text-[10px] text-[#8A85A8]">today at 21:14</span>
                </div>
                <p className="mt-0.5 text-[#B4B0CF] leading-relaxed">
                  Server is live on my fiber line — join link sent in DMs.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6650E6] text-[11px] font-bold text-white">
                R
              </div>
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-1.5 border-l-2 border-[#6650E6]/70 pl-2 text-[10px] text-[#8A85A8]">
                  <span>Replying to</span>
                  <span className="font-medium text-[#C9B7FF]">@Sora</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-[#EDEBFA]">Ren</span>
                  <span className="text-[10px] text-[#8A85A8]">today at 21:15</span>
                </div>
                <p className="mt-0.5 text-[#B4B0CF] leading-relaxed">
                  Switched hosts without logging out. Hopping into General Voice.
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#6650E6]/50 bg-[#272050] px-1.5 py-0.5 text-[10px] text-[#EDEBFA]">
                    ⚡ <span>3</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1E9E67]/30 border border-[#3DDC97]/40 text-[11px] font-bold text-[#3DDC97]">
                M
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-[#EDEBFA]">Mina</span>
                  <span className="text-[10px] text-[#8A85A8]">today at 21:16</span>
                </div>
                <p className="mt-0.5 text-[#B4B0CF] leading-relaxed">
                  Audio is super clean, screen share is up too.
                </p>
              </div>
            </div>
          </div>

          {/* Floating Voice Communication Panel */}
          <div className="mx-3 mb-2 self-end w-60 rounded-xl border border-[#30204F] bg-[#0E0D16]/95 p-2.5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <SpeakerHigh weight="duotone" className="h-3.5 w-3.5 shrink-0 text-[#3DDC97]" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold leading-tight text-[#3DDC97]">
                    Voice Connected
                  </p>
                  <p className="truncate text-[11px] text-[#EDEBFA]">General Voice</p>
                </div>
              </div>
              <span className="font-mono text-[9px] text-[#8A85A8]">18 ms</span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1">
              <div className="flex items-center justify-center rounded-md bg-[#1D1B2D] py-1 text-[#B4B0CF]">
                <Microphone weight="regular" className="h-3.5 w-3.5" />
              </div>
              <div className="flex items-center justify-center rounded-md bg-[#1D1B2D] py-1 text-[#B4B0CF]">
                <Headphones weight="regular" className="h-3.5 w-3.5" />
              </div>
              <div className="flex items-center justify-center rounded-md bg-[#FF6B7A]/20 py-1 text-[#FF6B7A]">
                <PhoneDisconnect weight="fill" className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>

          {/* Message Input */}
          <div className="px-3 pb-3 shrink-0">
            <div className="flex items-center gap-2 rounded-lg border border-[#2E2A47] bg-[#1D1B2D] px-3 py-2 text-xs text-[#8A85A8]">
              <ImageSquare weight="regular" className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">Message #general</span>
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#6650E6] text-white">
                <PaperPlaneRight weight="fill" className="h-3 w-3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
