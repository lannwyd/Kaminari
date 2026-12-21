import { WindowsLogo } from "@phosphor-icons/react/ssr";

export function WindowsIcon({ className = "h-4 w-4" }: { className?: string }) {
  return <WindowsLogo weight="fill" aria-hidden="true" className={className} />;
}
