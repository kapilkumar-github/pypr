/** Pypr prism (geometry from website/src/components/branding/pypr-symbol.tsx), one colour with facet tints. */
export function Mark({ className = "h-[18px] w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 66 54" className={className} aria-hidden>
      <defs>
        <mask id="pypr-admin-gaps">
          <rect width="66" height="54" fill="#fff" />
          <path d="M52 4 L46.7 29.4 M3 50 L46.7 29.4 M62 40 L46.7 29.4" stroke="#000" strokeWidth="2.6" />
        </mask>
      </defs>
      <g mask="url(#pypr-admin-gaps)" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeWidth="1">
        <path d="M52 4 L3 50 L46.7 29.4 Z" opacity="0.62" />
        <path d="M3 50 L62 40 L46.7 29.4 Z" />
        <path d="M52 4 L46.7 29.4 L62 40 Z" opacity="0.4" />
      </g>
    </svg>
  );
}
