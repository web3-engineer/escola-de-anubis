import { BotaoLink } from "@/components/ui/Botao";
import { FaixaHieroglifos } from "@/components/ornamentos/FaixaHieroglifos";

export const metadata = { title: "O rito de entrada" };

const PASSOS = [
  ["Convite", "A Escola é fechada. Você entra pelo código que alguém da casa te deu."],
  ["Credencial", "Um codinome e uma senha. Sem e-mail, sem conta de ninguém."],
  ["Nascimento", "Data, hora e cidade. Com isso desenhamos o seu Selo, o mapa astral."],
  ["Perguntas", "Sete perguntas curtas para saber em que capítulo do despertar você está."],
  ["Selo", "Seu mapa se revela, e a Escola passa a falar com você, não com todo mundo."],
];

export default function Rito() {
  return (
    <div className="text-center">
      <h1 className="font-titulo text-[2rem] tracking-[0.05em] text-ouro">O rito de entrada</h1>
      <p className="mx-auto mt-3 max-w-[44ch] font-leitura text-xl text-pergaminho/85 italic">
        Ninguém entra aqui como usuário. Você entra como centelha, com nome, céu e capítulo.
      </p>
      <FaixaHieroglifos className="my-9" />
      <ol className="mx-auto max-w-md space-y-5 text-left">
        {PASSOS.map(([t, d], i) => (
          <li key={t} className="flex gap-4">
            <span className="mt-0.5 font-titulo text-lg text-brasa">{i + 1}</span>
            <div>
              <p className="font-titulo text-[1.02rem] tracking-[0.04em] text-ouro">{t}</p>
              <p className="font-leitura text-lg leading-snug text-pergaminho/80">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <BotaoLink href="/rito/convite" className="mt-11">
        Tenho um convite
      </BotaoLink>
    </div>
  );
}
