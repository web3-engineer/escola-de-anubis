import { Chat } from "@/components/oraculo/Chat";
import { ListaConversas } from "@/components/oraculo/ListaConversas";
import { listarConversas, mapaVerbetes, restantesHoje } from "./dados";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Oráculo" };

/** O Oráculo tem duas portas: o ritual do dia (a carta) e a pergunta (o chat de três camadas). */
export default async function Oraculo() {
  const s = await exigirMembro();
  const [conversas, restantes] = await Promise.all([listarConversas(s), restantesHoje(s)]);
  return (
    <div className="space-y-10">
      <h1 className="sr-only">Oráculo</h1>
      <Chat trocas={[]} verbetes={mapaVerbetes()} restantes={restantes} />
      <ListaConversas conversas={conversas} />
      <Painel>
        <h2 className="font-titulo text-[1.35rem] text-ouro">O Tarô de Anúbis</h2>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">Corte o baralho, vire uma carta e explore o ritual do dia.</p>
        <div className="mt-4"><BotaoLink href="/ritual">Abrir o ritual</BotaoLink></div>
        <div className="mt-3"><BotaoLink href="/ritual/tres-cartas" variante="sutil">Tiragem de três cartas</BotaoLink></div>
      </Painel>
    </div>
  );
}
