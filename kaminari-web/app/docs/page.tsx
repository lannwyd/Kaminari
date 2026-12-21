import type { Metadata } from "next";
import Link from "next/link";
import { DOC_CATEGORIES } from "@/lib/docs-content";
import { DocsSidebar } from "@/components/docs/DocsSidebar";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Getting started, hosting with Kaminari Server, application usage, and troubleshooting documentation.",
};

export default function DocsPage() {
  return (
    <main className="relative flex-1 bg-[#0B061C]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-20 blur-[130px]"
        style={{ background: "radial-gradient(circle at 20% 0%, #873CFF, transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-6xl px-5 pt-28 pb-20 sm:px-8 sm:pt-32 sm:pb-24">
        <div className="border-b border-[#30204F] pb-10">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#A65BFF]">
            DOCUMENTATION CENTER
          </span>
          <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F5F0FF]">
            How to use Kaminari.
          </h1>
          <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-[#A99CC7]">
            Step-by-step guidance for joining a friend&apos;s server, hosting with Kaminari Server,
            configuring your shared database, and resolving connection issues.
          </p>
        </div>

        <div className="mt-10 flex flex-col lg:flex-row lg:gap-12">
          <DocsSidebar categories={DOC_CATEGORIES} />

          <div className="min-w-0 flex-1 space-y-14">
            {DOC_CATEGORIES.map((category) => (
              <section key={category.id} id={category.id} className="scroll-mt-24">
                <div className="border-b border-[#30204F] pb-4">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F0FF]">
                    {category.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#A99CC7]">{category.description}</p>
                </div>

                <div className="mt-6 space-y-6">
                  {category.items.map((item) => (
                    <article
                      key={item.id}
                      id={item.id}
                      className="scroll-mt-24 rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-7"
                    >
                      <h3 className="text-lg sm:text-xl font-semibold text-[#F5F0FF]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm font-medium text-[#C9B7FF]">
                        {item.summary}
                      </p>

                      <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#A99CC7]">
                        {item.paragraphs.map((p) => (
                          <p key={p}>{p}</p>
                        ))}
                      </div>

                      {item.bullets && (
                        <ul className="mt-4 space-y-1.5 list-disc pl-5 text-xs sm:text-sm text-[#A99CC7]">
                          {item.bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      )}

                      {item.codeBlock && (
                        <div className="mt-5 overflow-hidden rounded-xl border border-[#30204F] bg-[#0B061C]">
                          <div className="border-b border-[#30204F] bg-[#1A1038]/60 px-4 py-2 font-mono text-[11px] text-[#C9B7FF]">
                            {item.codeBlock.label}
                          </div>
                          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#F5F0FF]">
                            <code>{item.codeBlock.code}</code>
                          </pre>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ))}

            <div className="rounded-2xl border border-[#30204F] bg-[#120A2B] p-6 sm:p-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#F5F0FF]">
                  Ready to install Kaminari?
                </h3>
                <p className="mt-1 text-sm text-[#A99CC7]">
                  Head to the download center for Windows client and server installers.
                </p>
              </div>
              <Link
                href="/downloads"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#873CFF] px-5 py-2.5 text-sm font-semibold text-[#F5F0FF] transition-colors hover:bg-[#9752FF]"
              >
                Go to Downloads
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
