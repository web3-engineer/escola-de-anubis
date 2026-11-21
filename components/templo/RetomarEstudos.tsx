"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Painel } from "@/components/ui/Painel";
import { lerUltimoVerbete, listarProgressos } from "@/lib/biblioteca/preferencias";

const semAssinatura = () => () => {};
type Retrato = { livro: { obra: string; cap: number; ancora: string } | null; verbete: string | null };

/** "Retomar estudos": o livro e o verbete mais recentes deste aparelho. Os nomes vêm do servidor. */
export function RetomarEstudos({ obras, verbetes }: { obras: Record<string, { titulo: string; capitulos: number }>; verbetes: Record<string, string> }) {
  // Texto (não objeto) como retrato, para o React comparar por valor.
  const retrato = useSyncExternalStore(
    semAssinatura,
    () => {
      const livro = listarProgressos().find((p) => obras[p.obra] && p.cap >= 1 && p.cap <= obras[p.obra]!.capitulos) ?? null;
      const v = lerUltimoVerbete();
      const r: Retrato = { livro: livro && { obra: livro.obra, cap: livro.cap, ancora: livro.ancora }, verbete: v && verbetes[v.slug] ? v.slug : null };
      return JSON.stringify(r);
    },
    () => JSON.stringify({ livro: null, verbete: null } satisfies Retrato),
  );
  const { livro, verbete } = JSON.parse(retrato) as Retrato;
  if (!livro && !verbete) return null;
  const curto = (t: string) => t.split(" (")[0];
  return (
    <Painel>
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">RETOMAR ESTUDOS</p>
      <ul className="mt-2 space-y-2">
        {livro && (
          <li>
            <Link href={`/biblioteca/textos/${livro.obra}/${livro.cap}#${livro.ancora}`} className="font-leitura text-lg text-pergaminho/95 hover:text-ouro">
              Continuar <em>{curto(obras[livro.obra]!.titulo)}</em> · cap. {livro.cap}
            </Link>
          </li>
        )}
        {verbete && (
          <li>
            <Link href={`/biblioteca/v/${verbete}`} className="font-leitura text-lg text-pergaminho/95 hover:text-ouro">
              Voltar ao verbete <em>{verbetes[verbete]}</em>
            </Link>
          </li>
        )}
      </ul>
    </Painel>
  );
}
