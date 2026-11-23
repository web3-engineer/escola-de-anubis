import Link from "next/link";
import { Porta } from "@/components/ornamentos/Porta";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import type { PortaNoCaminho } from "@/lib/caminho/estado";
import { capitulo } from "@/lib/desperto/capitulos";
import { romano } from "@/lib/ritual/romano";

/** O topo do Templo: em que porta a pessoa está, as sete portas em linha e o próximo passo. */
export function SuaPorta({ portas, atual, feitas, total, pesar, completo }: { portas: PortaNoCaminho[]; atual: number; feitas: number; total: number; pesar: boolean; completo: boolean }) {
  const cap = capitulo(atual);
  return (
    <Painel as="article" className="overflow-hidden">
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-sangue/25 blur-3xl" />
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">{completo ? "O CAMINHO · PERCORRIDO" : `O CAMINHO · PORTA ${romano(atual)} DE VII`}</p>
      <h2 className="mt-1 font-titulo text-[1.5rem] text-ouro">{cap.nome}</h2>
      <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">{cap.tema}</p>

      <Link href="/caminho" aria-label="Ver as sete portas" className="mt-5 flex items-end gap-1">
        {portas.map((p, i) => (
          <span key={p.capitulo} className="flex flex-1 items-end gap-1 last:flex-none">
            <Porta
              tamanho={p.situacao === "atual" ? 30 : 22}
              cheia={p.situacao === "atravessada" || p.situacao === "vivida"}
              className={
                p.situacao === "atual"
                  ? "shrink-0 text-brasa drop-shadow-[0_0_8px_rgb(192_57_43/0.8)]"
                  : p.situacao === "fechada"
                    ? "shrink-0 text-bronze/35"
                    : "shrink-0 text-ouro"
              }
            />
            {i < portas.length - 1 && <span aria-hidden className={`mb-1 h-px flex-1 ${p.situacao === "fechada" || p.situacao === "atual" ? "bg-bronze/25" : "bg-ouro/60"}`} />}
          </span>
        ))}
      </Link>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cinza">
          {completo ? "As sete portas foram atravessadas." : pesar ? "As provas estão cumpridas. A balança espera." : `${feitas} de ${total} provas cumpridas nesta porta.`}
        </p>
        <BotaoLink href={pesar ? "/caminho/pesagem" : "/caminho"} variante={pesar ? "ritual" : "sutil"}>
          {pesar ? "Pesar o coração" : "Seguir o caminho"}
        </BotaoLink>
      </div>
    </Painel>
  );
}
