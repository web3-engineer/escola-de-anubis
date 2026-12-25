import { MoonPhase } from "astronomy-engine";
import Link from "next/link";
import { MeuSelo } from "@/components/selo/MeuSelo";
import { OutrosPortais } from "@/components/templo/Estande";
import type { Mapa } from "@/lib/astro/tipos";
import { exigirMembro } from "@/lib/sessao";
import { dataEmSaoPaulo } from "@/lib/templo/dia";

export const metadata = { title: "Meu Mapa Astral" };

export default async function Selo() {
  const s = await exigirMembro();
  const { data } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!data) return <p className="text-cinza">Seu mapa ainda não foi calculado. Volte ao rito para informar o nascimento.</p>;
  const agora = new Date();
  return (
    <div className="space-y-12">
      <MeuSelo nome={s.perfil.nome_exibicao} mapa={data.dados} capitulo={s.perfil.capitulo ?? 1} />
      <OutrosPortais aqui="/selo" angulo={MoonPhase(agora)} dia={dataEmSaoPaulo(agora).dia} />
      <p className="flex justify-center gap-8 text-center">
        <Link href="/selo/caderno" className="text-ouro underline-offset-4 hover:underline">Meu caderno</Link>
        <Link href="/templo" className="text-ouro underline-offset-4 hover:underline">Voltar ao Templo</Link>
      </p>
    </div>
  );
}
