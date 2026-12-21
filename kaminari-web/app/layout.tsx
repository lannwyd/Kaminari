import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getReleaseSnapshot } from "@/lib/releases";

export const metadata: Metadata = {
  title: {
    default: "Kaminari — Chat. Voice. Together.",
    template: "%s | Kaminari",
  },
  description:
    "A lightweight, friend-hosted communication platform built for you and your friends. Keep your servers, messages, and community — all in one place.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const snapshot = await getReleaseSnapshot();

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0B061C] text-[#F5F0FF] flex flex-col">
        <Navbar version={snapshot.latestVersion} repoUrl={snapshot.config.repoUrl} />
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer version={snapshot.latestVersion} repoUrl={snapshot.config.repoUrl} />
      </body>
    </html>
  );
}
