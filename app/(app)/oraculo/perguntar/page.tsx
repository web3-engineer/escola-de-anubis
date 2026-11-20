import { Chat } from "@/components/oraculo/Chat";
import { ListaConversas } from "@/components/oraculo/ListaConversas";
import { lerCarta } from "@/lib/conteudo/tarot";
import { tiragemDeHoje } from "@/lib/ritual/hoje";
import { perguntaDoRitual } from "@/lib/ritual/leitura";
import { exigirMembro } from "@/lib/sessao";
import { listarConversas, mapaVerbetes, restantesHoje } from "../dados";

export const metadata = { title: "Perguntar ao Oráculo" };

export default async function Perguntar({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const s = await exigirMembro();
  const { de } = await searchParams;
  const [conversas, restantes, perguntaInicial] = await Promise.all([listarConversas(s), restantesHoje(s), de === "ritual" ? perguntaDoUltimoRitual(s) : undefined]);
  return (
    <div>
      <header className="mb-8">
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Oráculo 3AM</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">
          Pergunte o que te acordou. A resposta vem em três camadas: o que as tradições registraram, quem viu isso hoje e o que diz ao seu Selo. Todo link
          vem de uma busca real.
        </p>
      </header>
      <ListaConversas conversas={conversas} />
      <Chat trocas={[]} verbetes={mapaVerbetes()} restantes={restantes} perguntaInicial={perguntaInicial} />
    </div>
  );
}

/** Pergunta pré-preenchida (nunca enviada) com a carta de HOJE (a de ontem à noite não vale). Nada da tiragem vai na URL. */
async function perguntaDoUltimoRitual(s: Awaited<ReturnType<typeof exigirMembro>>): Promise<string | undefined> {
  const { data } = await s.supabase.from("ritual_tiragens").select("dia, fuso_iana, carta, invertida").order("dia", { ascending: false }).limit(1);
  const t = tiragemDeHoje(data?.[0] as { dia: string; fuso_iana: string; carta: number; invertida: boolean } | undefined, new Date());
  const carta = t ? lerCarta(t.carta) : null;
  return t && carta ? perguntaDoRitual(carta.titulo, t.invertida) : undefined;
}
