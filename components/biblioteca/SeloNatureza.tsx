import { definicaoNatureza, rotuloNatureza, type Natureza } from "@/lib/biblioteca/natureza";

const ROTULO = "font-titulo text-[0.72rem] tracking-[0.2em] text-brasa";

/**
 * Selo da natureza do conteúdo. Completo: o rótulo abre a definição ("o que é isto?") sem JS.
 * Simples: só o rótulo, para usar dentro de links (sem aninhar elemento interativo).
 */
export function SeloNatureza({ natureza, simples = false, className = "" }: { natureza: Natureza; simples?: boolean; className?: string }) {
  if (simples) return <span className={`${ROTULO} ${className}`}>{rotuloNatureza(natureza)}</span>;
  return (
    <details className={`group inline-block ${className}`}>
      <summary className={`${ROTULO} cursor-pointer list-none border border-brasa/50 px-2 py-0.5 hover:border-brasa`} title="O que é isto?">
        {rotuloNatureza(natureza)}
      </summary>
      <p className="mt-2 max-w-sm text-sm text-pergaminho/95">{definicaoNatureza(natureza)}</p>
    </details>
  );
}
