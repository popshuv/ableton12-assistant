export function Logo({
  size = 28,
  animated = false,
  className = "",
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  const inner = Math.round(size * 0.62);
  return (
    <span
      className={`logo-mark ${
        animated ? "is-animated" : ""
      } inline-flex items-center justify-center rounded-xl accent-gradient ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        className="logo-bars text-black/90"
        width={inner}
        height={inner}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden
      >
        <rect x="3.5" y="8" width="3" height="8" rx="1.5" />
        <rect x="8.5" y="4" width="3" height="16" rx="1.5" />
        <rect x="13.5" y="6.5" width="3" height="11" rx="1.5" />
        <rect x="18.5" y="9.5" width="3" height="5" rx="1.5" />
      </svg>
    </span>
  );
}
