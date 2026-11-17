/** Lua vermelho-sangue com crateras (ruído SVG), que respira devagar. */
export function Lua({ className = "", respirar = true }: { className?: string; respirar?: boolean }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={`${respirar ? "lua-respira" : ""} ${className}`}>
      <defs>
        <radialGradient id="lua-g" cx="42%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#c0392b" />
          <stop offset="55%" stopColor="#7e1a17" />
          <stop offset="100%" stopColor="#2a0807" />
        </radialGradient>
        <filter id="lua-crateras" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="7" />
          <feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.01  0 0 0 0 0.01  0 0 0 -1.6 1.25" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="lua-halo" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#7e1a17" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7e1a17" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="100" fill="url(#lua-halo)" />
      <circle cx="100" cy="100" r="74" fill="url(#lua-g)" />
      <circle cx="100" cy="100" r="74" fill="#000" filter="url(#lua-crateras)" opacity="0.55" />
    </svg>
  );
}
