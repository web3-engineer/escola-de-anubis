import Link from "next/link";
import { redirect } from "next/navigation";
import { Markdown } from "@/components/biblioteca/Markdown";
import { FormCandidatura } from "@/components/alquimia/FormCandidatura";
import { lerTermo } from "@/lib/alquimia/fichas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Candidatura à Alquimia" };

export default async function Candidatura() {
  const s = await exigirMembro();
  if (s.perfil.alquimia_status === "aprovado" || s.perfil.alquimia_status === "pendente") redirect("/alquimia");
  const termo = lerTermo();
  return (
    <div>
      <Link href="/alquimia" className="text-sm text-cinza hover:text-pergaminho">← Alquimia</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[1.9rem] tracking-[0.04em] text-ouro">Termo da Alquimia</h1>
      <div className="mb-8 max-h-[50vh] overflow-y-auto border border-bronze/30 p-5">
        {termo ? <Markdown>{termo}</Markdown> : <p className="text-cinza italic">O termo está sendo escrito.</p>}
      </div>
      <FormCandidatura />
    </div>
  );
}
