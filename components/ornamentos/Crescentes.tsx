/** Par de luas crescentes empilhadas em uma haste vertical, como nas laterais da arte. */
export function Crescentes({ espelhar = false, className = "" }: { espelhar?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 40 220"
      aria-hidden
      className={className}
      style={espelhar ? { transform: "scaleX(-1)" } : undefined}
    >
      <line x1="20" y1="0" x2="20" y2="70" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="20" cy="74" r="2" fill="currentColor" />
      <path d="M26 84a16 16 0 1 0 0 30a13 13 0 1 1 0-30Z" fill="currentColor" />
      <path d="M26 120a16 16 0 1 0 0 30a13 13 0 1 1 0-30Z" fill="currentColor" opacity="0.85" />
      <circle cx="20" cy="160" r="2" fill="currentColor" />
      <line x1="20" y1="164" x2="20" y2="220" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}
