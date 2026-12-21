"use client";

import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react/ssr";
import type { DocCategory } from "@/lib/docs-content";
import { cn } from "@/lib/utils";

interface DocsSidebarProps {
  categories: DocCategory[];
}

export function DocsSidebar({ categories }: DocsSidebarProps) {
  const [activeId, setActiveId] = useState<string>(
    categories[0]?.items[0]?.id ?? "what-is-kaminari"
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleJump = (id: string) => {
    setActiveId(id);
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      {/* Mobile collapsible table of contents */}
      <div className="lg:hidden mb-8 rounded-xl border border-[#30204F] bg-[#120A2B]">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-[#F5F0FF]"
        >
          <span>Documentation Navigation</span>
          <CaretDown
            weight="bold"
            className={cn(
              "h-4 w-4 text-[#A65BFF] transition-transform",
              mobileOpen && "rotate-180"
            )}
          />
        </button>

        {mobileOpen && (
          <div className="border-t border-[#30204F] px-4 py-3 space-y-4">
            {categories.map((cat) => (
              <div key={cat.id}>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#A65BFF]">
                  {cat.title}
                </p>
                <div className="mt-1.5 flex flex-col gap-1">
                  {cat.items.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => handleJump(item.id)}
                      className={cn(
                        "rounded-md px-2.5 py-1.5 text-xs transition-colors",
                        activeId === item.id
                          ? "bg-[#1A1038] text-[#F5F0FF] font-medium"
                          : "text-[#A99CC7] hover:text-[#F5F0FF]"
                      )}
                    >
                      {item.title}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-3 space-y-6">
          {categories.map((cat) => (
            <div key={cat.id}>
              <a
                href={`#${cat.id}`}
                onClick={() => setActiveId(cat.id)}
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A65BFF] hover:text-[#C9B7FF]"
              >
                {cat.title}
              </a>
              <ul className="mt-2.5 space-y-1 border-l border-[#30204F] pl-3">
                {cat.items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={() => setActiveId(item.id)}
                      className={cn(
                        "block rounded-md px-2.5 py-1.5 text-xs transition-colors",
                        activeId === item.id
                          ? "bg-[#1A1038] text-[#F5F0FF] font-medium"
                          : "text-[#A99CC7] hover:bg-[#120A2B] hover:text-[#F5F0FF]"
                      )}
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}
