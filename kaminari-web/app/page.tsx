import { Hero } from "@/components/home/Hero";
import { Features } from "@/components/home/Features";
import { HostingArchitecture } from "@/components/home/HostingArchitecture";
import { FinalCTA } from "@/components/home/FinalCTA";
import { getReleaseSnapshot } from "@/lib/releases";

export default async function HomePage() {
  const snapshot = await getReleaseSnapshot();

  return (
    <main className="flex-1">
      <Hero version={snapshot.latestVersion} repoUrl={snapshot.config.repoUrl} />
      <Features />
      <HostingArchitecture />
      <FinalCTA repoUrl={snapshot.config.repoUrl} />
    </main>
  );
}
