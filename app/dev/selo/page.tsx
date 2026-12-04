import { notFound } from "next/navigation";
import { Revelacao } from "@/components/rito/Revelacao";
import { calcularMapa } from "@/lib/astro/mapa";
import { capitulo } from "@/lib/desperto/capitulos";

/** Prévia local da revelação do Selo com um mapa de exemplo (só em desenvolvimento, sem login nem banco). */
export default async function PreviaSelo({ searchParams }: { searchParams: Promise<{ hora?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { hora } = await searchParams;
  const mapa = calcularMapa({ data: "1990-03-02", hora: hora === "nao" ? null : "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center overflow-clip px-6 pt-14 pb-16">
      <p className="mb-4 text-sm text-cinza">Prévia local da revelação do Selo (mapa de exemplo)</p>
      <div className="relative w-full max-w-xl">
        <Revelacao nome="Centelha" mapa={mapa} capitulo={capitulo(3)} />
      </div>
    </main>
  );
}
