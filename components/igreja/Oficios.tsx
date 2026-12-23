import { BotaoLink } from "@/components/ui/Botao";
import { OFICIOS } from "@/lib/igreja/culto";

/** Os três ofícios, passo a passo. O que se diz em voz alta vem em destaque. */
export function Oficios() {
  return (
    <div className="mt-4 space-y-3">
      {OFICIOS.map((o) => (
        <details key={o.slug} className="abre vidro px-6">
          <summary className="flex items-center justify-between gap-4 py-5">
            <span className="min-w-0">
              <span className="block font-titulo text-[1.12rem] text-pergaminho">{o.nome}</span>
              <span className="mt-0.5 block text-[0.95rem] text-cinza">{o.quando}</span>
            </span>
            <span aria-hidden className="abre-sinal shrink-0 text-2xl leading-none text-ouro">+</span>
          </summary>
          <div className="pb-6">
            <p className="font-leitura text-[1.1rem] text-pergaminho/85"><strong className="font-semibold text-pergaminho">Você precisa de:</strong> {o.precisa}</p>
            <ol className="mt-4 space-y-4">
              {o.passos.map((p, i) => (
                <li key={i} className="flex gap-4">
                  <span aria-hidden className="w-5 shrink-0 pt-0.5 text-right font-titulo text-ouro">{i + 1}</span>
                  <div className="min-w-0 font-leitura text-[1.15rem] leading-snug text-pergaminho/95">
                    <p>{p.faz}</p>
                    {p.diz && <p className="mt-1 text-[1.2rem] text-ouro italic">“{p.diz}”</p>}
                  </div>
                </li>
              ))}
            </ol>
            {o.link && <BotaoLink href={o.link.href} variante="sutil" className="mt-6">{o.link.rotulo}</BotaoLink>}
          </div>
        </details>
      ))}
    </div>
  );
}
