import { Balanca } from "@/components/balanca/Balanca";
import { declaracoesDaPosicao, posicaoDoCiclo } from "@/lib/balanca/ciclo";
import { pesagensFeitas, ultimaPesagem } from "@/lib/balanca/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "A Balança" };

export default async function BalancaPage() {
  const s = await exigirMembro();
  const [ultima, feitas] = await Promise.all([ultimaPesagem(s.supabase), pesagensFeitas(s.supabase)]);
  // O "hoje" é decidido no cliente (fuso do aparelho): o servidor entrega os dois trios possíveis.
  return <Balanca ultima={ultima} ultimaCriadaEm={ultima?.criado_em ?? null} trioUltima={ultima ? declaracoesDaPosicao(ultima.ciclo_pos) : null} trioProxima={declaracoesDaPosicao(posicaoDoCiclo(feitas))} />;
}
