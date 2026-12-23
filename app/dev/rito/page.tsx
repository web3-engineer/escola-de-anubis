import { notFound } from "next/navigation";
import LayoutRito from "@/app/rito/layout";
import { RitoConvite } from "@/components/rito/RitoConvite";
import { RitoCredencial } from "@/components/rito/RitoCredencial";
import { PreviaCeu } from "@/components/rito/PreviaCeu";
import { RitoNascimento } from "@/components/rito/RitoNascimento";
import { RitoPerguntas } from "@/components/rito/RitoPerguntas";
import { PERGUNTAS_PADRAO } from "@/lib/desperto/perguntas";

/** Prévia local dos cartões do rito e da mandala (só em desenvolvimento): ?etapa=convite|credencial|nascimento|ceu|perguntas. */
export default async function PreviaRito({ searchParams }: { searchParams: Promise<{ etapa?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { etapa } = await searchParams;
  return (
    <LayoutRito>
      {etapa === "credencial" ? (
        <RitoCredencial />
      ) : etapa === "nascimento" ? (
        <RitoNascimento inicial={{ nome: "Iara Luz" }} />
      ) : etapa === "ceu" ? (
        <PreviaCeu />
      ) : etapa === "perguntas" ? (
        <RitoPerguntas perguntas={PERGUNTAS_PADRAO} />
      ) : (
        <RitoConvite portaAberta codigoInicial="" />
      )}
    </LayoutRito>
  );
}
