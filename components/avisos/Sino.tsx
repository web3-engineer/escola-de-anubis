import Link from "next/link";

/**
 * O sino da caixa de avisos, com o contador de não lidos. É só um link e não define posição nem visibilidade:
 * quem o usa o põe dentro de um contêiner (fixo no celular, na lateral no desktop).
 */
export function Sino({ naoLidas, comRotulo = false, className = "" }: { naoLidas: number; comRotulo?: boolean; className?: string }) {
  const contador = naoLidas > 99 ? "99+" : String(naoLidas);
  return (
    <Link
      href="/avisos"
      aria-label={naoLidas > 0 ? `Avisos, ${naoLidas} ${naoLidas === 1 ? "não lido" : "não lidos"}` : "Avisos"}
      className={`flex items-center gap-3 text-cinza hover:text-pergaminho ${className}`}
    >
      <span className="relative flex">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
          <path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {naoLidas > 0 && !comRotulo && (
          <span aria-hidden className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brasa px-1 text-[0.65rem] leading-none text-pergaminho">
            {contador}
          </span>
        )}
      </span>
      {comRotulo && <span>Avisos</span>}
      {naoLidas > 0 && comRotulo && (
        <span aria-hidden className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brasa px-1 text-[0.7rem] leading-none text-pergaminho">
          {contador}
        </span>
      )}
    </Link>
  );
}
