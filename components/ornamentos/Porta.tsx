/**
 * Uma porta do Duat: duas torres de pilone, a verga e o disco solar.
 * `cheia` preenche as torres (porta atravessada); vazia, é só o traço.
 */
export function Porta({ tamanho = 40, cheia = false, className = "" }: { tamanho?: number; cheia?: boolean; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 40 40" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M4.5 36 L7.5 10 L16 10 L16.5 36 Z" fill={cheia ? "currentColor" : "none"} fillOpacity={cheia ? 0.28 : 0} />
      <path d="M23.5 36 L24 10 L32.5 10 L35.5 36 Z" fill={cheia ? "currentColor" : "none"} fillOpacity={cheia ? 0.28 : 0} />
      <path d="M14 14.5 H26 V18 H14 Z" />
      <path d="M16.5 36 V18 M23.5 36 V18" />
      <circle cx="20" cy="5.5" r="2.6" fill={cheia ? "currentColor" : "none"} />
      <path d="M2 36 H38" />
    </svg>
  );
}
