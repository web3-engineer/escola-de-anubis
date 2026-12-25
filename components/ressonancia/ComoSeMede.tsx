import type { ReactNode } from "react";
import { Quadro } from "./Quadro";

const Fonte = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className="text-ouro underline underline-offset-4">{children}</a>;
const TEXTO = "mt-1.5 font-leitura text-[1.25rem] leading-snug text-pergaminho/95";

/** Uma soma de ondas, como a que sai da bobina. */
const sinal = (x: number) => 9 * Math.sin(x * 0.11) + 6 * Math.sin(x * 0.2 + 1) + 4 * Math.sin(x * 0.29 + 2) + 2.6 * Math.sin(x * 0.53);
const linha = (f: (x: number) => number, y: number) => `M${Array.from({ length: 141 }, (_, i) => `${10 + i * 2} ${(y - f(i * 2)).toFixed(1)}`).join("L")}`;
const Figura = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 300 130" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto h-auto w-full max-w-[15rem] text-ouro sm:max-w-[19rem]">{children}</svg>;

const PASSOS = [
  {
    titulo: "A bobina escuta",
    texto: "Num observatório da Califórnia há duas bobinas, uma virada para o norte e outra para o leste: fio enrolado muitas e muitas vezes em volta de um núcleo. Quando a onda da Terra passa por elas, nasce no fio um sinal elétrico. Ele é fraquíssimo: essa onda é dezenas de milhões de vezes mais fraca que a força que move a agulha da bússola.",
    figura: (
      <Figura>
        <path d="M40 65h220" strokeWidth="13" opacity=".28" />
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${72 + i * 11} 88c-9-6-9-40 0-46s13 40 4 46`} />)}
        {[0, 1, 2].map((i) => <path key={i} className="terra-soa" style={{ animationDelay: `${i * 0.35}s` }} d={`M${20 + i * 14} ${20 + i * 4}q${-9} ${45 - i * 4} 0 ${90 - i * 8}`} stroke="var(--raio)" />)}
        <path d="M230 88v26h40" />
      </Figura>
    ),
  },
  {
    titulo: "O aparelho anota",
    texto: "Duzentas vezes por segundo, dia e noite, ele escreve o tamanho desse sinal. O resultado é um risco tremido, com todas as vozes misturadas, como uma orquestra ouvida atrás da porta.",
    figura: <Figura><path d={linha((x) => sinal(x) * 1.6, 65)} stroke="var(--raio)" /><path d="M10 118h280" opacity=".4" strokeWidth="1.2" /></Figura>,
  },
  {
    titulo: "A conta separa as vozes",
    texto: "Uma conta antiga, a de Fourier, faz com o sinal o que o ouvido faz com o acorde: separa cada nota e diz a força de cada uma. A Escola refaz essa conta a cada cinco minutos de medição e tira do caminho as linhas finas da rede elétrica e das máquinas.",
    figura: <Figura>{[[9, 0.11, 28], [6, 0.2, 66], [4.6, 0.29, 102]].map(([a, w, y]) => <path key={y} d={linha((x) => a! * 1.5 * Math.sin(x * w!), y!)} />)}</Figura>,
  },
];

/** De onde vem cada número da página, e como ele é medido. */
export function ComoSeMede() {
  return (
    <section aria-labelledby="como-se-mede">
      <h2 id="como-se-mede" className="font-titulo text-[1.5rem] text-balance text-ouro">Como isso é medido</h2>

      <h3 className="mt-6 font-titulo text-[1.3rem] text-pergaminho">Os raios, vistos do espaço</h3>
      <p className={TEXTO}>
        Dois satélites da NOAA, a agência do governo dos Estados Unidos que cuida do tempo, ficam parados a 36 mil quilômetros sobre as Américas. Cada um leva uma câmera que olha só para a luz dos raios, quinhentas vezes por segundo, de dia e de noite. A cada 20 segundos chega um arquivo com o lugar e a força de cada clarão. A Escola conta os clarões e multiplica por três: são os raios por minuto. <Fonte href="https://registry.opendata.aws/noaa-goes/">Ver a fonte</Fonte>
      </p>

      <h3 className="mt-10 font-titulo text-[1.3rem] text-pergaminho">A batida, ouvida no chão</h3>
      <ol className="mt-4 space-y-8">
        {PASSOS.map((p) => (
          <li key={p.titulo} className="grid items-center gap-x-8 gap-y-3 sm:grid-cols-[16rem_1fr]">
            {p.figura}
            <div>
              <h4 className="font-titulo text-[1.2rem] text-pergaminho">{p.titulo}</h4>
              <p className={TEXTO}>{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-10 font-titulo text-[1.3rem] text-pergaminho">E o dia inteiro vira uma imagem</h3>
      <p className={`${TEXTO} mb-5`}>
        Leia da esquerda para a direita: são 24 horas. De baixo para cima, vai do grave ao agudo. A cor mostra a força. As faixas deitadas são as vozes da Terra, sempre na mesma altura. Elas clareiam quando é tarde nas grandes terras de tempestade, e escurecem quando o céu se acalma.
      </p>
      <Quadro />
      <p className="mt-4 text-cinza">
        O sensor fica no observatório de Piñon Flat (rede PY, da Universidade da Califórnia em San Diego), e o sinal vem do arquivo aberto da EarthScope. <Fonte href="https://www.fdsn.org/networks/detail/PY/">Ver a fonte</Fonte>. As instituições publicam os dados e não têm ligação com a Escola.
      </p>
    </section>
  );
}
