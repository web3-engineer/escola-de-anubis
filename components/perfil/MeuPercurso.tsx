import Link from "next/link";
import type { ReactNode } from "react";
import { Bolinha } from "@/components/avisos/Bolinha";
import { IconeBalanca, IconeSelo, IconeSeta } from "@/components/nav/icones";
import { Porta } from "@/components/ornamentos/Porta";
import type { Mapa } from "@/lib/astro/tipos";
import { lerPendencias } from "@/lib/avisos/consultas";
import { ultimaPesagem } from "@/lib/balanca/consultas";
import { pesos } from "@/lib/balanca/resumo";
import { travessias } from "@/lib/caminho/consultas";
import { caminhoCompleto, normalizarCapitulo } from "@/lib/caminho/estado";
import { linhasDoPercurso } from "@/lib/perfil/percurso";
import type { exigirMembro } from "@/lib/sessao";

/** O que é só da pessoa: o Selo, o Caminho e a Balança. Aparece no perfil dela e em nenhum outro. */
export async function MeuPercurso({ s, className = "" }: { s: Awaited<ReturnType<typeof exigirMembro>>; className?: string }) {
  const [{ data: chart }, ts, pesagem, { areas }] = await Promise.all([
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).maybeSingle<{ dados: Mapa }>(),
    travessias(s.supabase, s.user.id),
    ultimaPesagem(s.supabase),
    lerPendencias(s.supabase),
  ]);
  const atual = normalizarCapitulo(s.perfil.capitulo);
  const linhas = linhasDoPercurso({ mapa: chart?.dados ?? null, capitulo: atual, completo: caminhoCompleto(atual, ts), pesagem: pesagem && { dia: pesagem.dia, pesos: pesos(pesagem.respostas) } });
  const itens: [string, string, string, ReactNode, number | undefined][] = [
    ["/selo", "Meu Mapa Astral", linhas.selo, <IconeSelo key="i" tamanho={28} />, 0],
    ["/caminho", "O Caminho", linhas.caminho, <Porta key="i" tamanho={28} />, areas["/caminho"]],
    ["/balanca", "A Balança", linhas.balanca, <IconeBalanca key="i" tamanho={28} />, areas["/balanca"]],
  ];
  return (
    <nav aria-label="Seu percurso" className={className}>
      <ul className="vidro divide-y divide-bronze/25 px-5">
        {itens.map(([href, nome, linha, icone, novas]) => (
          <li key={href}>
            <Link href={href} className="group flex items-center gap-4 py-4">
              <span className="relative shrink-0 text-ouro">{icone}<Bolinha quantos={novas} className="absolute -top-0.5 -right-1" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-titulo text-[1.05rem] text-ouro">{nome}</span>
                <span className="block font-leitura text-[1.05rem] leading-snug text-pergaminho/90">{linha}</span>
              </span>
              <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
