import type { ReactNode } from "react";
import { pontosDaTerra } from "@/lib/ressonancia/terra";

const CX = 160;
const CY = 118;
/** Uma volta em torno da Terra com `n` ondas. */
const onda = (r: number, alto: number, n: number) => `M${Array.from({ length: 121 }, (_, k) => {
  const a = (k * Math.PI) / 60;
  const q = r + alto * Math.cos(n * a);
  return `${(CX + q * Math.sin(a)).toFixed(1)} ${(CY - q * Math.cos(a)).toFixed(1)}`;
}).join("L")}Z`;

/** A mesma Terra do globo, de frente para as Américas, num traço só de pontinhos. */
const LON = (-58 * Math.PI) / 180;
const CHAO = pontosDaTerra()
  .filter((_, i) => i % 2 === 0)
  .map(([x, y, z]) => [y * Math.cos(LON) - x * Math.sin(LON), z, x * Math.cos(LON) + y * Math.sin(LON)] as const)
  .filter(([, , fundo]) => fundo > 0.12)
  .map(([x, y]) => `M${(CX + 58 * x).toFixed(1)} ${(CY - 58 * y).toFixed(1)}h0`)
  .join("");

const Terra = ({ children }: { children?: ReactNode }) => (
  <svg viewBox="0 0 320 236" aria-hidden fill="none" className="mx-auto h-auto w-full max-w-[19rem] text-ouro">
    <circle cx={CX} cy={CY} r="60" fill="#13204a" stroke="currentColor" strokeWidth="1.2" />
    <use href="#terra-chao" />
    <circle cx={CX} cy={CY} r="100" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 6" opacity=".8" />
    {children}
  </svg>
);

const PASSOS: { titulo: string; texto: string; figura: ReactNode }[] = [
  {
    titulo: "O céu golpeia",
    texto: "Sempre há tempestade em algum lugar. No mundo inteiro caem cerca de quarenta e cinco raios por segundo, de dia e de noite, desde antes de haver gente para ouvir.",
    figura: <Terra><path className="terra-raio" d="m160 22-8 17h9l-7 18M238 66l-15 10 8 6-16 12M84 70l15 9-7 7 14 11" stroke="var(--raio)" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" /></Terra>,
  },
  {
    titulo: "A onda dá a volta ao mundo",
    texto: "Cada raio solta uma onda que não consegue escapar: fica presa entre o chão e a ionosfera, o teto elétrico do céu. Na velocidade da luz, ela dá mais de sete voltas na Terra a cada segundo.",
    figura: <Terra><circle className="terra-volta" cx={CX} cy={CY} r="78" stroke="var(--raio)" strokeWidth="3" strokeLinecap="round" strokeDasharray="120 370" /></Terra>,
  },
  {
    titulo: "A Terra soa",
    texto: "Quando a onda encontra a própria cauda, as duas se somam, e o planeta inteiro vibra como um sino tocado sem parar. A nota mais grave fica perto de 7,83 Hz. É a ressonância de Schumann, que o povo chama de batimento do coração da Terra.",
    figura: <Terra><g className="terra-onda" stroke="var(--raio)" strokeWidth="2.4"><path d={onda(78, 9, 3)} /><path d={onda(78, -9, 3)} opacity=".4" /></g></Terra>,
  },
];

/** O que é a ressonância, em três cenas. Serve à página dela e à de boas-vindas. */
export function OQueE({ titulo = "O que é a ressonância de Schumann" }: { titulo?: string }) {
  return (
    <section aria-labelledby="o-que-e">
      <h2 id="o-que-e" className="font-titulo text-[1.5rem] text-balance text-ouro">{titulo}</h2>
      <svg aria-hidden width="0" height="0" className="absolute"><path id="terra-chao" d={CHAO} stroke="#e8c887" strokeWidth="1.9" strokeLinecap="round" /></svg>
      <ol className="mt-5 space-y-8">
        {PASSOS.map((p) => (
          <li key={p.titulo} className="grid items-center gap-x-8 gap-y-3 sm:grid-cols-[16rem_1fr] sm:[&:nth-child(even)>:first-child]:order-2 sm:[&:nth-child(even)]:grid-cols-[1fr_16rem]">
            <div>{p.figura}</div>
            <div>
              <h3 className="font-titulo text-[1.25rem] text-pergaminho">{p.titulo}</h3>
              <p className="mt-1.5 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-8 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">
        O físico Winfried Otto Schumann fez a conta em 1952, e em 1960 os aparelhos confirmaram: ela estava lá. O salmista já tinha ouvido: “Os céus declaram a glória de Deus” (Salmo 19). A Escola escuta essa batida como quem reza, com o silêncio primeiro e as palavras depois.
      </p>
    </section>
  );
}
