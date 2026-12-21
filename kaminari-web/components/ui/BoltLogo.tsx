import { cn } from "@/lib/utils";

interface BoltLogoProps {
  variant?: "client" | "server";
  className?: string;
  decorative?: boolean;
  alt?: string;
}

/**
 * Renders the original engraved monochrome Kaminari logo artwork.
 * Uses the standalone bolt for Kaminari and the bolt-with-gear icon for Kaminari Server.
 */
export function BoltLogo({
  variant = "client",
  className,
  decorative = false,
  alt,
}: BoltLogoProps) {
  const src =
    variant === "server" ? "/logos/kaminari-server-bolt.png" : "/logos/kaminari-bolt.png";
  const resolvedAlt =
    alt ??
    (variant === "server"
      ? "Kaminari Server engraved lightning bolt and gear logo"
      : "Kaminari engraved lightning bolt logo");

  return (
    <img
      src={src}
      alt={decorative ? "" : resolvedAlt}
      aria-hidden={decorative ? true : undefined}
      draggable={false}
      className={cn(
        "select-none object-contain",
        !decorative && "drop-shadow-[0_0_1px_rgba(245,240,255,0.28)]",
        className
      )}
    />
  );
}
