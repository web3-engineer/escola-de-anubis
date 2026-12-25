import { Chat } from "@/components/oraculo/Chat";
import { abertura, listarConversas, mapaVerbetes, restantesHoje } from "./dados";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { podePublicar } from "@/lib/forum/casa";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Oráculo" };

/** O Oráculo tem duas portas: o ritual do dia (a carta) e a pergunta (o chat de três camadas). */
export default async function Oraculo() {
  const s = await exigirMembro();
  const [conversas, restantes, fala] = await Promise.all([listarConversas(s), restantesHoje(s), abertura(s)]);
  return (
    <Chat publica={podePublicar(s.perfil)} trocas={[]} verbetes={mapaVerbetes()} restantes={restantes} conversas={conversas} abertura={fala}>
      <Painel>
        <h2 className="font-titulo text-[1.35rem] text-ouro">O Tarô de Anúbis</h2>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">As cartas se abrem entre as estrelas. Escolha a sua e revele o que ela diz.</p>
        <div className="mt-4"><BotaoLink href="/ritual?mesa=1">Abrir o ritual</BotaoLink></div>
      </Painel>
    </Chat>
  );
}
