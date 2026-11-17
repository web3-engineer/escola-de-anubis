/** Divisória: linha fina com uma faixa curta de sinais ao centro (ankh, olho, lua, pena). */
export function FaixaHieroglifos({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-bronze ${className}`} aria-hidden>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-bronze/60" />
      <svg viewBox="0 0 120 16" className="h-4 w-[120px]" fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M6 2v12M2 6h8M6 2a2.5 2.5 0 1 1 0 0" />
        <path d="M22 8c4-5 12-5 16 0c-4 5-12 5-16 0Z" />
        <circle cx="30" cy="8" r="1.6" fill="currentColor" />
        <path d="M30 11.5l-1.5 3.5" />
        <path d="M58 3a5 5 0 1 0 0 10a4 4 0 1 1 0-10Z" fill="currentColor" stroke="none" />
        <path d="M80 14c0-6 2-10 5-12c1 4 0 8-5 12Z" />
        <path d="M96 4h12M96 8h12M96 12h12" opacity="0.7" />
        <circle cx="116" cy="8" r="1.4" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-bronze/60" />
    </div>
  );
}
