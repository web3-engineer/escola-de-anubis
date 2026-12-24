import { Chat } from "@/components/oraculo/Chat";
import { ListaConversas } from "@/components/oraculo/ListaConversas";
import { lerCarta } from "@/lib/conteudo/tarot";
import { tiragemDeHoje } from "@/lib/ritual/hoje";
import { perguntaDoRitual } from "@/lib/ritual/leitura";
import { exigirMembro } from "@/lib/sessao";
import { abertura, listarConversas, mapaVerbetes, restantesHoje } from "../dados";

export const metadata = { title: "Perguntar ao Oráculo" };

export default async function Perguntar({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const s = await exigirMembro();
  const { de } = await searchParams;
  const [conversas, restantes, perguntaInicial, fala] = await Promise.all([listarConversas(s), restantesHoje(s), de === "ritual" ? perguntaDoUltimoRitual(s) : undefined, abertura(s)]);
  return (
    <div>
      <h1 className="sr-only">Oráculo</h1>
      <Chat trocas={[]} verbetes={mapaVerbetes()} restantes={restantes} perguntaInicial={perguntaInicial} abertura={perguntaInicial ? undefined : fala} />
      <div className="mt-10"><ListaConversas conversas={conversas} /></div>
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
