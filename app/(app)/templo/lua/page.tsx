import { MoonPhase } from "astronomy-engine";
import Link from "next/link";
import { DesenhoLua } from "@/components/templo/DesenhoLua";
import { IconeFase } from "@/components/templo/IconeFase";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { luaDoDia, NOME_FASE } from "@/lib/astro/luaDoDia";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import { faseDoCiclo, momentoPorExtenso, PALAVRAS_FASE, proximasFases, TEXTO_FASE } from "@/lib/templo/dia";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Fase da Lua" };

export default async function FaseDaLua() {
  await exigirMembro();
  const agora = new Date();
  const lua = luaDoDia(agora);
  const fase = faseDoCiclo(agora);
  const texto = TEXTO_FASE[fase];
  const fases = proximasFases(agora, 30);

  return (
    <div className="space-y-10">
      <TopoPagina titulo="Fase da Lua" subtitulo={`${NOME_FASE[fase]} em ${NOME_SIGNO[lua.signo]}`} />

      <div className="flex flex-col items-center gap-3 text-center">
        <DesenhoLua angulo={MoonPhase(agora)} className="h-44 w-44" />
        <p className="flex items-center gap-2 font-titulo text-[1.1rem] tracking-[0.08em] text-ouro">
          <IconeFase fase={fase} tamanho={22} />
          {NOME_FASE[fase]}
        </p>
        <p className="font-leitura text-lg text-cinza italic">
          {Math.round(lua.iluminacao * 100)}% iluminada agora · {PALAVRAS_FASE[fase]}
        </p>
      </div>

      <section aria-labelledby="pede" className="vidro p-6">
        <h2 id="pede" className="font-titulo text-[0.85rem] tracking-[0.22em] text-brasa uppercase">O que esta fase pede</h2>
        <p className="mt-3 font-leitura text-[1.2rem] leading-relaxed text-pergaminho/95">{texto.pede}</p>
        <h3 className="mt-6 font-titulo text-[0.85rem] tracking-[0.22em] text-brasa uppercase">Práticas para o ciclo</h3>
        <ul className="mt-3 space-y-2 font-leitura text-[1.15rem] text-pergaminho/95">
          {texto.praticas.map((p) => (
            <li key={p} className="flex gap-3">
              <span aria-hidden className="text-ouro">☥</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="proximas">
        <h2 id="proximas" className="font-titulo text-[1.15rem] tracking-[0.08em] text-ouro">Próximas fases</h2>
        <ul className="mt-3 divide-y divide-bronze/25 border-y border-bronze/25">
          {fases.map((f) => (
            <li key={f.quando.toISOString()} className="flex items-center gap-4 py-3">
              <IconeFase fase={f.fase} tamanho={26} className="shrink-0 text-ouro" />
              <span className="min-w-0">
                <span className="block font-titulo text-[0.98rem] text-pergaminho">{NOME_FASE[f.fase]}</span>
                <span className="block font-leitura text-[1.05rem] text-cinza first-letter:uppercase">{momentoPorExtenso(f.quando)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Link href="/templo" className="inline-block text-sm text-ouro underline-offset-4 hover:underline">
        ← Voltar ao Templo
      </Link>
    </div>
  );
}
