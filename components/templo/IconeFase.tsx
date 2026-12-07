import type { FaseLua } from "@/lib/astro/luaDoDia";

/**
 * A fase da Lua como é vista do hemisfério sul (do Brasil): a crescente acende pela esquerda, a minguante pela direita.
 * Decorativo: o nome da fase vem sempre escrito ao lado.
 */
export function IconeFase({ fase, tamanho = 28, className = "" }: { fase: FaseLua; tamanho?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden className={className}>
      <circle cx="12" cy="12" r="9.5" fill={fase === "cheia" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" />
      {fase === "crescente" && <path d="M12 2.5a9.5 9.5 0 0 0 0 19Z" fill="currentColor" />}
      {fase === "minguante" && <path d="M12 2.5a9.5 9.5 0 0 1 0 19Z" fill="currentColor" />}
    </svg>
  );
}
