import { Chat } from "@/components/oraculo/Chat";
import { ListaConversas } from "@/components/oraculo/ListaConversas";
import { exigirMembro } from "@/lib/sessao";
import { listarConversas, mapaVerbetes, restantesHoje } from "./dados";

export const metadata = { title: "Oráculo 3AM" };

export default async function Oraculo() {
  const s = await exigirMembro();
  const [conversas, restantes] = await Promise.all([listarConversas(s), restantesHoje(s)]);
  return (
    <div>
      <header className="mb-8">
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Oráculo 3AM</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/75 italic">
          Pergunte o que te acordou. A resposta vem em três camadas: o que as tradições registraram, quem viu isso hoje e o que diz ao seu Selo. Todo link
          vem de uma busca real.
        </p>
      </header>
      <ListaConversas conversas={conversas} />
      <Chat trocas={[]} verbetes={mapaVerbetes()} restantes={restantes} />
    </div>
  );
}
