import Link from "next/link";
import { ArvoreDeNascimento } from "@/components/arvore/ArvoreDeNascimento";
import type { Mapa } from "@/lib/astro/tipos";
import { normalizarCapitulo } from "@/lib/caminho/estado";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Árvore de nascimento" };

type LinhaNascimento = { data: string; hora: string | null; lat: number; lon: number; fuso_iana: string };

export default async function PaginaArvore() {
  const s = await exigirMembro();
  const [{ data: chart }, { data: n }] = await Promise.all([
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).maybeSingle<{ dados: Mapa }>(),
    s.supabase.from("birth_data").select("data, hora, lat, lon, fuso_iana").eq("user_id", s.user.id).maybeSingle<LinhaNascimento>(),
  ]);
  if (!chart || !n) {
    return (
      <p className="text-cinza">
        A sua Árvore nasce dos dados do nascimento. <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Informar o nascimento</Link>
      </p>
    );
  }
  return (
    <ArvoreDeNascimento
      mapa={chart.dados}
      nascimento={{ data: n.data, hora: n.hora, lat: n.lat, lon: n.lon, fusoIana: n.fuso_iana }}
      capitulo={normalizarCapitulo(s.perfil.capitulo)}
    />
  );
}
