import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Oráculo" };

/** O Oráculo tem duas portas: o ritual do dia (a carta) e a pergunta (o chat de três camadas). */
export default async function Oraculo() {
  await exigirMembro();
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Oráculo</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Duas portas: um ritual curto para o dia, ou uma pergunta para ir fundo.</p>
      </header>

      <Painel>
        <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">RITUAL DE HOJE</p>
        <h2 className="mt-1 font-titulo text-[1.35rem] text-ouro">O Tarô de Anúbis</h2>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">Corte o baralho, vire uma carta e leia o que ela e o céu do dia têm a dizer. Leva cerca de um minuto.</p>
        <div className="mt-4">
          <BotaoLink href="/ritual">Abrir o ritual</BotaoLink>
        </div>
      </Painel>

      <Painel>
        <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">PERGUNTAR</p>
        <h2 className="mt-1 font-titulo text-[1.35rem] text-ouro">O Oráculo 3AM</h2>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">Pergunte o que te acordou. A resposta vem em três camadas: antiga, recente e pessoal.</p>
        <div className="mt-4">
          <BotaoLink href="/oraculo/perguntar" variante="sutil">Fazer uma pergunta</BotaoLink>
        </div>
      </Painel>
    </div>
  );
}
