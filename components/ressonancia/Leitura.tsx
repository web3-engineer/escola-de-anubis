"use client";

import { useEffect, type ReactNode } from "react";
import { BotaoLink } from "@/components/ui/Botao";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { TERRA } from "@/lib/compartilhar";
import { atualizar, semear, useTocador } from "@/lib/ressonancia/tocador";
import { NOMINAIS, type Ressonancia } from "@/lib/ressonancia/tipos";
import { Espectro } from "./Espectro";
import { Globo } from "./Globo";
import { Musicas } from "./Musicas";
import { Ondas } from "./Ondas";
import { BotaoOuvir } from "./TocadorDaTerra";

const dia = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(iso)).replace(/,? às /, ", às ").replace(/(\d+)$/, "$1h");
export const duas = (f: number) => f.toFixed(2).replace(".", ",");

/** Mantém a leitura em dia enquanto a página está à vista. */
export function useLeitura(inicial: Ressonancia | null) {
  const estado = useTocador();
  useEffect(() => {
    semear(inicial);
    void atualizar();
    const t = setInterval(() => !document.hidden && void atualizar(), 20_000);
    return () => clearInterval(t);
  }, [inicial]);
  return { ...estado, leitura: estado.leitura ?? inicial };
}

/** No alto, a leitura de agora; no meio, a explicação (`children`); no fim, as músicas. */
export function Leitura({ inicial, livros, children }: { inicial: Ressonancia | null; livros: string; children: ReactNode }) {
  const { leitura, semLeitura, tocando, atual } = useLeitura(inicial);
  const ultima = leitura?.medidas.at(-1);
  const f1 = ultima?.modos[0]?.f;
  const raios = leitura?.raios;
  // Compara com a hora do servidor que gravou a leitura, e não com o relógio do aparelho.
  const vivos = raios && +new Date(leitura.em) - +new Date(raios.ate) < 10 * 60_000;
  const deAgora = ultima && ultima.hora === ultima.medidaEm;

  return (
    <div className="space-y-14">
      <section aria-label="A leitura de agora" className="terra-agora text-center">
        <Globo className="mx-auto -mt-6 max-w-[34rem]" />
        <div>
        <p className="-mt-3 font-titulo text-[clamp(3rem,15vw,5rem)] leading-none text-ouro tabular-nums">
          {f1 ? duas(f1) : "7,83"}<span className="ml-2 text-[.4em] text-pergaminho">Hz</span>
        </p>
        <Ondas className="mx-auto mt-3 h-[4.5rem] w-full max-w-[30rem]" />
        {!f1 && <p className="mt-1 text-cinza">Batida média. A leitura desta hora está chegando.</p>}
        <div className="mt-4 flex flex-wrap items-start justify-center gap-3"><BotaoOuvir /><Compartilhar {...TERRA} /></div>
        <p className="mt-4"><a href="#musica" className="inline-flex min-h-11 items-center text-ouro underline underline-offset-4">Ver todas as músicas</a></p>
        </div>
        <dl className="mt-8 grid gap-x-8 gap-y-4 border-y border-bronze/25 py-5 text-left sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-2 font-titulo text-[1.15rem] text-pergaminho">{vivos && <span aria-hidden className="terra-vivo" />}{vivos ? `${raios.porMinuto.toLocaleString("pt-BR")} raios por minuto` : "Raios"}</dt>
            <dd className="mt-1 text-cinza">{vivos ? "Ao vivo, nas Américas e nos oceanos em volta. Cada clarão no globo é um raio que acabou de cair. Gire a Terra com o dedo." : "Os satélites ainda não responderam. A página tenta de novo sozinha."}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 font-titulo text-[1.15rem] text-pergaminho">{deAgora && <span aria-hidden className="terra-vivo" />}{deAgora ? "Batida ao vivo" : "Batida medida"}</dt>
            <dd className="mt-1 text-cinza">
              {!ultima ? "O sensor ainda não respondeu. A página tenta de novo sozinha." : deAgora ? "Pelo sensor da Califórnia, na última hora." : `Pelo sensor da Califórnia em ${dia(ultima.medidaEm)}. Ele está em silêncio agora: esta é a medida guardada mais próxima, nesta mesma hora e época do ano.`}
            </dd>
          </div>
        </dl>
        {semLeitura && !leitura && <p role="status" className="mt-4 text-cinza">A primeira leitura está chegando.</p>}
      </section>

      {children}

      {leitura && leitura.medidas.length > 0 && (
        <section aria-labelledby="vozes">
          <h2 id="vozes" className="font-titulo text-[1.5rem] text-ouro">As cinco vozes</h2>
          <p className="mt-2 mb-5 max-w-[60ch] font-leitura text-[1.2rem] leading-snug text-pergaminho/95">A Terra não dá uma nota só. Como todo sino, soa várias ao mesmo tempo. Onde o desenho sobe, há uma voz.</p>
          <Espectro medidas={leitura.medidas} />
        </section>
      )}

      <section aria-labelledby="traducao">
        <h2 id="traducao" className="font-titulo text-[1.5rem] text-ouro">Como a batida vira música</h2>
        <p className="mt-2 max-w-[60ch] font-leitura text-[1.2rem] leading-snug text-pergaminho/95">Dobrar uma frequência dá a mesma nota, uma oitava acima. A Escola sobe e desce a voz da Terra de oitava em oitava, até ela caber no nosso ouvido. A nota continua a mesma.</p>
        <Traducao f1={(tocando && atual?.f1) || f1 || NOMINAIS[0]} />
        <p className="mt-5 text-cinza">A escolha da escala e dos instrumentos é da Escola. Aqui a ressonância é escuta e oração: não é tratamento e não substitui o seu médico.</p>
      </section>

      <section aria-labelledby="musica" className="scroll-mt-24">
        <h2 id="musica" className="mb-6 text-center font-titulo text-[1.5rem] text-ouro">A música que a Terra faz</h2>
        <Musicas />
        <p className="mt-5 font-leitura text-[1.2rem] leading-snug text-pergaminho/95">
          A cada cinco minutos nasce outra, com o céu daquele instante. Ela continua tocando enquanto você lê, anda pela Escola ou apaga a tela. Segure o ícone da Terra para mudar o volume.
        </p>
        <p className="mt-5 text-center"><BotaoLink href={livros}>Ler com a Terra ao fundo</BotaoLink></p>
      </section>
    </div>
  );
}

/** As contas, com os números de agora: o que se ouve é a leitura, só mudada de oitava. */
function Traducao({ f1 }: { f1: number }) {
  const linhas = [
    ["O tambor", `${duas(f1)} Hz é grave demais para o ouvido. Três oitavas abaixo, vira ${((f1 * 60) / 8).toFixed(1).replace(".", ",")} batidas por minuto: o passo de um coração em repouso.`],
    ["A nota de base", `Quatro oitavas acima, a mesma batida soa em ${Math.round(f1 * 16)} Hz. É o chão de todos os acordes.`],
    ["Os sinos", "São as cinco vozes juntas, cinco oitavas acima, cada uma com a força que o sensor mediu."],
    ["A harpa e a flauta", "Cada nota é um raio. Os do norte soam agudos e os do sul, graves. Os do leste vêm da direita e os do oeste, da esquerda."],
  ];
  return (
    <dl className="mt-4 divide-y divide-bronze/20 border-y border-bronze/20">
      {linhas.map(([nome, texto]) => (
        <div key={nome} className="grid gap-x-6 py-4 sm:grid-cols-[11rem_1fr]">
          <dt className="font-titulo text-[1.1rem] text-pergaminho">{nome}</dt>
          <dd className="font-leitura text-[1.2rem] leading-snug text-pergaminho/95">{texto}</dd>
        </div>
      ))}
    </dl>
  );
}
