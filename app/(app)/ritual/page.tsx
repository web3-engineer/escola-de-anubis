import { DateTime } from "luxon";
import { Ritual } from "@/components/mesa/Ritual";
import { diaLocal } from "@/lib/ritual/dia";
import { diasComRitualNoMes, listarTiragens } from "@/lib/ritual/consultas";
import { montarLeitura } from "@/lib/ritual/leitura";
import { TIRAGENS_POR_DIA } from "@/lib/ritual/limite";
import { diasDoMes } from "@/lib/ritual/vigilia";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Ritual de hoje" };

export default async function RitualPage({ searchParams }: { searchParams: Promise<{ mesa?: string }> }) {
  const { mesa } = await searchParams;
  const s = await exigirMembro();
  // A Vigília mostra o mês de São Paulo (o público da Escola); o "hoje" do ritual segue o fuso do aparelho, no cliente.
  const mes = diaLocal(new Date(), "America/Sao_Paulo").slice(0, 7);
  const [recentes, dias, { data: mapa }, { data: prefs }] = await Promise.all([
    listarTiragens(s.supabase, TIRAGENS_POR_DIA),
    diasComRitualNoMes(s.supabase, mes),
    s.supabase.from("charts").select("user_id").eq("user_id", s.user.id).maybeSingle(),
    s.supabase.from("notificacao_preferencias").select("lembrete_ativo").eq("user_id", s.user.id).maybeSingle<{ lembrete_ativo: boolean }>(),
  ]);
  const ultima = recentes[0];
  const inicio = DateTime.fromISO(`${mes}-01`).weekday % 7; // 0 = domingo
  return (
    <Ritual
      direto={mesa === "1"}
      ultima={ultima ? { tiragem: ultima, leitura: montarLeitura(ultima), feitas: recentes.filter((t) => t.dia === ultima.dia).length } : null}
      vigilia={{ dias: diasDoMes(mes, dias), inicio }}
      temMapa={mapa !== null}
      lembreteAtivo={prefs?.lembrete_ativo === true}
    />
  );
}
