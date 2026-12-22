import { notFound } from "next/navigation";
import { VeuDaChegada } from "@/components/rito/Chegada";
import { ArvoreDeNascimento } from "@/components/arvore/ArvoreDeNascimento";
import { calcularMapa } from "@/lib/astro/mapa";
import { normalizarCapitulo } from "@/lib/caminho/estado";

/** Prévia local da Árvore (só em desenvolvimento, sem login nem banco): `?porta=1..7`, `?hora=nao`, `?data=AAAA-MM-DD`. */
export default async function PreviaArvore({ searchParams }: { searchParams: Promise<{ porta?: string; hora?: string; data?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { porta, hora, data = "1990-03-02" } = await searchParams;
  const nascimento = { data, hora: hora === "nao" ? null : "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" };
  return (
    <main className="relative z-10 mx-auto max-w-2xl px-6 py-14">
      <VeuDaChegada />
      <ArvoreDeNascimento mapa={calcularMapa(nascimento)} nascimento={nascimento} capitulo={normalizarCapitulo(Number(porta ?? 1))} />
    </main>
  );
}
