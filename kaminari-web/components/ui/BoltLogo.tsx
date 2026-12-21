import { cn } from "@/lib/utils";

interface BoltLogoProps {
  className?: string;
  decorative?: boolean;
  alt?: string;
}

/**
 * Renders the original standalone engraved black-and-white Kaminari lightning bolt.
 * Never uses the gear variant and preserves original engraved monochrome artwork.
 */
export function BoltLogo({
  className,
  decorative = false,
  alt = "Kaminari engraved lightning bolt logo",
}: BoltLogoProps) {
  return (
    <img
      src="/logos/kaminari-bolt.png"
      alt={decorative ? "" : alt}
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
