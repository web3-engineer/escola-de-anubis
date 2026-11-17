/** Estrela de 8 pontas, como a que coroa o círculo na arte de referência. */
export function Estrela8({ tamanho = 28, className = "" }: { tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 40 40" aria-hidden className={className}>
      <path
        d="M20 0 L22 18 L40 20 L22 22 L20 40 L18 22 L0 20 L18 18 Z"
        fill="currentColor"
      />
      <path d="M20 8 L21 19 L32 20 L21 21 L20 32 L19 21 L8 20 L19 19 Z" fill="currentColor" transform="rotate(45 20 20)" opacity="0.7" />
    </svg>
  );
}
