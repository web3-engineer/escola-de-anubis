import Link from "next/link";
import type { CSSProperties } from "react";
import { ProvaItem } from "@/components/caminho/ProvaItem";
import { CartaoEstudo } from "@/components/estudos/CartaoEstudo";
import { Porta } from "@/components/ornamentos/Porta";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { provasMarcadas, travessias } from "@/lib/caminho/consultas";
import { caminhoCompleto, montarCaminho, normalizarCapitulo, podePesar, type PortaNoCaminho } from "@/lib/caminho/estado";
import { porta } from "@/lib/caminho/portas";
import { capitulo } from "@/lib/desperto/capitulos";
import { acervo, doCaminho, estudosDaPessoa, estudosNovos } from "@/lib/estudos/consultas";
import { mostrarEtapa } from "@/lib/estudos/etapas";
import { romano } from "@/lib/ritual/romano";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "O Caminho" };

const dataCurta = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

const COR: Record<PortaNoCaminho["situacao"], string> = {
  atravessada: "text-ouro",
  vivida: "text-ouro/70",
  atual: "text-brasa drop-shadow-[0_0_10px_rgb(192_57_43/0.85)]",
  fechada: "text-bronze/30",
};

export default async function Caminho({ searchParams }: PageProps<"/caminho">) {
  const s = await exigirMembro();
  const atual = normalizarCapitulo(s.perfil.capitulo);
  const [feitas, ts, todos, novos, livros] = await Promise.all([provasMarcadas(s.supabase, s.user.id, atual), travessias(s.supabase, s.user.id), estudosDaPessoa(s.supabase), estudosNovos(s.supabase), acervo(s.supabase)]);
  // Os cumpridos descem para o fim da lista.
  const estudos = doCaminho(todos).sort((a, b) => Number(!a.proxima) - Number(!b.proxima));
  const portas = montarCaminho(atual, ts);
  const completo = caminhoCompleto(atual, ts);
  const pesar = !completo && podePesar(atual, feitas);
  const { atravessou } = await searchParams;
  const recem = Number(Array.isArray(atravessou) ? atravessou[0] : atravessou);
  const abriu = ts.some((t) => t.capitulo === recem) ? recem : null;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">O Caminho</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">
          Sete portas, do Chamado ao Retorno. Em cada uma, três provas e a Pesagem do Coração. Só você vê o seu caminho: não há placar nem pressa.
        </p>
      </header>

      {abriu && (
        <Painel as="div" className="surgir border-ouro/60 text-center">
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">A BALANÇA SE NIVELOU</p>
          {abriu < 7 ? (
            <>
              <p className="mt-2 font-titulo text-[1.3rem] text-ouro">A porta {romano(abriu + 1)} se abriu: {capitulo(abriu + 1).nome}</p>
              <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">{capitulo(abriu + 1).tema}</p>
              <Link href="/selo/arvore" className="mt-3 inline-block text-sm text-cinza underline-offset-4 hover:text-pergaminho hover:underline">Uma luz se acendeu na sua Árvore de nascimento</Link>
            </>
          ) : (
            <p className="mt-2 font-titulo text-[1.3rem] text-ouro">Você atravessou a última porta.</p>
          )}
        </Painel>
      )}

      {estudos.length > 0 && (
        <section>
          <h2 className="font-titulo text-[1.3rem] text-ouro">Estudos da Escola</h2>
          <ul className="mt-3 space-y-2.5">
            {estudos.map((e) => (
              <li key={e.estudo.id}><CartaoEstudo id={e.estudo.id} titulo={e.estudo.titulo} proxima={e.proxima && mostrarEtapa(e.proxima, livros).texto} feitas={e.feitas.length} total={e.total} novo={novos.has(e.estudo.id)} /></li>
            ))}
          </ul>
        </section>
      )}

      <ol className="caminho-timeline relative">
        <span aria-hidden className="caminho-traco absolute top-6 bottom-6 left-5 w-px bg-gradient-to-b from-ouro/60 via-bronze/30 to-bronze/10" />
        {portas.map((p, indice) => {
          const cap = capitulo(p.capitulo);
          const dados = porta(p.capitulo)!;
          const aberta = p.situacao === "atual" && !completo;
          return (
            <li key={p.capitulo} aria-current={p.situacao === "atual" ? "step" : undefined} className="caminho-porta relative flex gap-4 pb-8 last:pb-0" style={{ "--ordem": indice } as CSSProperties}>
              <div className="relative z-10 flex w-10 shrink-0 justify-center bg-noite py-1">
                <Porta tamanho={40} cheia={p.situacao === "atravessada" || p.situacao === "vivida"} className={`${COR[p.situacao]} ${aberta ? "caminho-porta-atual" : ""}`} />
              </div>
              <div className="min-w-0 flex-1 pt-1">
                <p className={`font-titulo text-[0.75rem] tracking-[0.22em] ${p.situacao === "fechada" ? "text-cinza/70" : "text-brasa"}`}>PORTA {romano(p.capitulo)}</p>
                <h2 className={`font-titulo text-[1.25rem] ${p.situacao === "fechada" ? "text-cinza" : "text-ouro"}`}>{cap.nome}</h2>

                {p.situacao === "fechada" && <p className="mt-1 text-sm text-cinza">Ainda fechada.</p>}
                {p.situacao === "vivida" && <p className="mt-1 text-sm text-cinza">Vivida antes da Escola: o rito de entrada te trouxe adiante desta porta.</p>}
                {p.travessia && (
                  <details className="mt-1">
                    <summary className="cursor-pointer py-1 text-sm text-cinza hover:text-pergaminho">
                      Atravessada em {dataCurta(p.travessia.atravessado_em)} · <span className="text-ouro">o que você disse na pesagem</span>
                    </summary>
                    <dl className="mt-2 space-y-3 border-l border-bronze/30 pl-4">
                      {dados.pesagem.map((q, i) => (
                        <div key={i}>
                          <dt className="text-sm text-cinza">{q}</dt>
                          <dd className="font-leitura text-lg whitespace-pre-line wrap-anywhere text-pergaminho/95">{p.travessia!.respostas[i] ?? ""}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}

                {aberta && (
                  <Painel className="mt-3 p-5">
                    <p className="font-leitura text-lg text-pergaminho/95 italic">{cap.tema}</p>
                    <h3 className="mt-4 font-titulo text-[0.85rem] tracking-[0.2em] text-bronze">AS PROVAS</h3>
                    <ul className="mt-1 divide-y divide-bronze/15">
                      {dados.provas.map((x) => <ProvaItem key={x.id} prova={x} feita={feitas.includes(x.id)} />)}
                    </ul>
                    <div className="mt-5 border-t border-bronze/20 pt-5">
                      {pesar ? (
                        <BotaoLink href="/caminho/pesagem">Pesar o coração</BotaoLink>
                      ) : (
                        <p className="text-sm text-cinza">Cumpra as três provas, no seu tempo, para pesar o coração e abrir a porta seguinte.</p>
                      )}
                    </div>
                  </Painel>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {completo && (
        <Painel className="text-center">
          <p className="font-titulo text-[1.2rem] text-ouro">As sete portas foram atravessadas.</p>
          <p className="mt-2 font-leitura text-lg text-pergaminho/95">O caminho não termina aqui: quem atravessou volta para guiar a tribo. Releia o que você disse em cada porta quando quiser.</p>
        </Painel>
      )}
    </div>
  );
}
