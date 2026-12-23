import { notFound } from "next/navigation";
import { Revelacao } from "@/components/rito/Revelacao";
import { PreviaDeAgora } from "@/components/ceu/PreviaDeAgora";
import { montarAgora } from "@/lib/ceu/agora";
import { MeuSelo } from "@/components/selo/MeuSelo";
import { calcularMapa } from "@/lib/astro/mapa";
import { lerNodo, lerRaio, lerSigno } from "@/lib/conteudo/astro";
import { capitulo } from "@/lib/desperto/capitulos";
import { roteiroDoSelo } from "@/lib/ceu/roteiroDoSelo";
import { montarRevelacoes } from "@/lib/rito/revelacoes";

/**
 * Prévia local do Selo com um mapa de exemplo (só em desenvolvimento, sem login nem banco).
 * `?tela=leitura` mostra o Meu Selo; `?tela=agora` o céu de agora (`&agora=2026-12-23T15:00Z` escolhe o instante); `?hora=nao` tira a hora; `?data=AAAA-MM-DD` troca o dia.
 */
export default async function PreviaSelo({ searchParams }: { searchParams: Promise<{ hora?: string; data?: string; tela?: string; agora?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { hora, data = "1990-03-02", tela, agora } = await searchParams;
  const mapa = calcularMapa({ data, hora: hora === "nao" ? null : "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
  if (tela === "agora") return <PreviaDeAgora dados={montarAgora(agora ? new Date(agora) : new Date(), "America/Fortaleza", { lat: -3.73, lon: -38.52 }, mapa)} />;
  if (tela === "leitura") {
    return (
      <main className="relative z-10 mx-auto max-w-2xl px-6 py-14">
        <MeuSelo nome="Centelha" mapa={mapa} capitulo={3} />
      </main>
    );
  }
  const revelacoes = montarRevelacoes(mapa, capitulo(3), { signo: lerSigno, nodo: lerNodo, raio: lerRaio });
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center overflow-clip px-6 pt-14 pb-16">
      <p className="mb-4 text-sm text-cinza">Prévia local da revelação do Selo (mapa de exemplo)</p>
      <div className="relative w-full max-w-xl">
        <Revelacao nome="Centelha" mapa={mapa} revelacoes={revelacoes} viagem={roteiroDoSelo(mapa, revelacoes, 3)} proximo={{ href: "/dev/selo", rotulo: "Continuar" }} />
      </div>
    </main>
  );
}
