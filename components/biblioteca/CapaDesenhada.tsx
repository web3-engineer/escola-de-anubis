import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { tituloCurto } from "@/lib/biblioteca/capa";

/**
 * Capa desenhada pela Escola, para o livro que não tem capa real de edição antiga:
 * pano na cor da lombada, moldura e título em dourado. Com `sobreCapaReal`, só o título (capa de pano sem letras).
 */
export function CapaDesenhada({ titulo, autor, cor, sobreCapaReal = false }: { titulo: string; autor?: string; cor: string; sobreCapaReal?: boolean }) {
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-between text-center ${sobreCapaReal ? "" : "p-[9%]"}`}
      style={sobreCapaReal ? undefined : { background: `radial-gradient(ellipse at 50% 30%, color-mix(in srgb, ${cor} 78%, white), ${cor} 70%)` }}
    >
      {!sobreCapaReal && <span aria-hidden className="pointer-events-none absolute inset-[5%] border border-[#d6b46a]/55" />}
      {sobreCapaReal ? <span /> : <Estrela8 tamanho={16} className="relative text-[#d6b46a]" />}
      <span className="relative px-[10%] font-titulo text-[0.72rem] leading-tight tracking-[0.06em] text-[#e3c47a] [text-shadow:0_1px_1px_rgb(0_0_0/.7)]">{tituloCurto(titulo)}</span>
      {sobreCapaReal || !autor ? <span /> : <span className="relative font-leitura text-[0.62rem] italic text-[#e3c47a]/85">{autor}</span>}
    </div>
  );
}
