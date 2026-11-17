export function Ankh({ tamanho = 16, className = "" }: { tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho * 0.62} height={tamanho} viewBox="0 0 20 32" aria-hidden className={className}>
      <path
        d="M10 1.5c-3.6 0-6 3-6 6.6 0 3.2 2.2 6.4 4.6 8.4H1.5v3.2h7V30.5h3V19.7h7v-3.2h-7.1c2.4-2 4.6-5.2 4.6-8.4 0-3.6-2.4-6.6-6-6.6Zm0 3c1.9 0 3 1.6 3 3.6 0 2.4-1.6 4.9-3 6.4-1.4-1.5-3-4-3-6.4 0-2 1.1-3.6 3-3.6Z"
        fill="currentColor"
      />
    </svg>
  );
}
