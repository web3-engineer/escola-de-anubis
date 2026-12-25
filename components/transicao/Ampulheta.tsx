const VIDRO = "M12 9C12 22 21.5 26 21.5 32S12 42 12 55H36C36 42 26.5 38 26.5 32S36 22 36 9Z";

/** Uma ampulheta de ouro: a areia desce, ela vira, e começa de novo (ver .ampulheta em globals.css). */
export function Ampulheta({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden className={`ampulheta ${className}`} fill="none">
      <defs>
        <clipPath id="amp-cima"><path d="M13.5 9C13.5 21 22.5 26 22.5 32H25.5C25.5 26 34.5 21 34.5 9Z" /></clipPath>
        <clipPath id="amp-baixo"><path d="M22.5 32C22.5 38 13.5 43 13.5 55H34.5C34.5 43 25.5 38 25.5 32Z" /></clipPath>
      </defs>
      <path d={VIDRO} className="ampulheta-vidro" />
      <g clipPath="url(#amp-cima)"><rect className="ampulheta-cima" x="10" y="14" width="28" height="18" /></g>
      <g clipPath="url(#amp-baixo)"><rect className="ampulheta-baixo" x="10" y="41" width="28" height="18" /></g>
      <path className="ampulheta-fio" d="M24 31V55" />
      <path d="M8 6.5H40M8 57.5H40" className="ampulheta-base" />
    </svg>
  );
}
