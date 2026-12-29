const GLYPHS = [
  // Sliders / branches
  <>
    <path d="M5 6v12M12 6v12M19 6v12M3 10h4M10 14h4M17 8h4" />
  </>,
  // Panel / sidebar
  <>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M9.5 4v16M12.5 9h4.5M12.5 12.5h3" />
  </>,
  // Concentric circle / target
  <>
    <circle cx="12" cy="12" r="7.5" />
    <path d="M8.2 12h7.6M12 8.2v7.6" />
  </>,
  // Grid
  <>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </>,
  // Nested squares
  <>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <rect x="8.5" y="8.5" width="7" height="7" rx="2" />
  </>,
  // Connected nodes
  <>
    <circle cx="7" cy="7" r="2.2" />
    <circle cx="17" cy="9" r="2.2" />
    <circle cx="10" cy="17" r="2.2" />
    <path d="m9 7.7 5.8.9M8.3 9l1.1 5.9M14.9 10.4l-3.2 4.8" />
  </>,
];

function variantFor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % GLYPHS.length;
}

export function ProjectGlyph({
  seed,
  variant,
  size = 17,
  className,
}: {
  seed: string;
  variant?: number;
  size?: number;
  className?: string;
}) {
  const glyph =
    typeof variant === "number"
      ? GLYPHS[((variant % GLYPHS.length) + GLYPHS.length) % GLYPHS.length]
      : GLYPHS[variantFor(seed)];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {glyph}
    </svg>
  );
}
