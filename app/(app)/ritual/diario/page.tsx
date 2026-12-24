import Link from "next/link";
import { DateTime } from "luxon";
import { ApagarTiragem } from "@/components/mesa/ApagarTiragem";
import { NotaDiario } from "@/components/mesa/NotaDiario";
import { Painel } from "@/components/ui/Painel";
import { listarTiragens } from "@/lib/ritual/consultas";
import { montarLeitura } from "@/lib/ritual/leitura";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Diário do ritual" };

const UM_DIA = 24 * 3600 * 1000;

export default async function Diario() {
  const s = await exigirMembro();
  const tiragens = await listarTiragens(s.supabase);
  const agora = DateTime.now().toMillis();
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm">
          <Link href="/ritual" className="text-cinza hover:text-pergaminho">← Ritual de hoje</Link>
        </p>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Diário</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Toda carta que você tira fica aqui, com o céu do dia e a nota que você quiser deixar.</p>
      </header>

      {tiragens.length === 0 ? (
        <p className="font-leitura text-lg text-cinza italic">Nada por aqui ainda. A primeira carta aparece depois do seu primeiro ritual.</p>
      ) : (
        <ul className="space-y-6">
          {tiragens.map((t) => {
            const l = montarLeitura(t);
            const data = DateTime.fromISO(t.dia).setLocale("pt-BR").toFormat("d 'de' LLLL 'de' yyyy");
            const podeApagar = agora - new Date(t.criado_em).getTime() > UM_DIA;
            return (
              <li key={t.id} id={t.id} className="scroll-mt-28 md:scroll-mt-20">
                <Painel as="article" className="space-y-3">
                  <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa uppercase">{data}</p>
                  <h2 className="font-titulo text-[1.3rem] text-ouro">
                    <Link href={`/ritual/codice/${t.carta}`} className="hover:underline">{tituloDaCarta(l.carta.titulo, l.invertida)}</Link>
                  </h2>
                  <p className="font-leitura text-lg text-pergaminho/95">{l.frases.lua}</p>
                  {l.frases.transito && <p className="font-leitura text-lg text-pergaminho/95">{l.frases.transito}</p>}
                  <NotaDiario id={t.id} notaInicial={t.nota} />
                  {podeApagar && <ApagarTiragem id={t.id} />}
                </Painel>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
