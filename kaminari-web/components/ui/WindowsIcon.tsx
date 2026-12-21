export function WindowsIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M0 2.25 6.6 1.35v5.95H0V2.25Zm7.4-1.02L16 0v7.3H7.4V1.23ZM0 8.1h6.6v5.95L0 13.15V8.1Zm7.4 0H16V15.4l-8.6-1.22V8.1Z" />
    </svg>
  );
}
