import { headers } from "next/headers";
import { MeusConvites, type ConviteDoMembro } from "@/components/convites/MeusConvites";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { origemDe } from "@/lib/origem";
import { exigirMembro } from "@/lib/sessao";
import { dataEmSaoPaulo } from "@/lib/templo/dia";

export const metadata = { title: "Meus convites" };

export default async function Convites() {
  const s = await exigirMembro();
  const [{ data: restantes }, { data: convites }] = await Promise.all([
    s.supabase.rpc("convites_restantes"),
    s.supabase.rpc("meus_convites"),
  ]);
  const origem = origemDe(await headers());
  return (
    <div className="space-y-8">
      <TopoPagina titulo="Meus convites" subtitulo="A Escola cresce por quem já está nela." />
      <MeusConvites
        restantes={typeof restantes === "number" ? restantes : 0}
        ano={dataEmSaoPaulo(new Date()).ano}
        convites={(convites ?? []) as ConviteDoMembro[]}
        origem={origem}
        suspenso={s.perfil.suspenso}
      />
    </div>
  );
}
