import Link from "next/link";
import { redirect } from "next/navigation";
import { Pesagem } from "@/components/caminho/Pesagem";
import { provasMarcadas, travessias } from "@/lib/caminho/consultas";
import { caminhoCompleto, normalizarCapitulo, podePesar } from "@/lib/caminho/estado";
import { porta } from "@/lib/caminho/portas";
import { capitulo } from "@/lib/desperto/capitulos";
import { romano } from "@/lib/ritual/romano";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Pesagem do Coração" };

export default async function PaginaPesagem() {
  const s = await exigirMembro();
  const atual = normalizarCapitulo(s.perfil.capitulo);
  const [feitas, ts] = await Promise.all([provasMarcadas(s.supabase, s.user.id, atual), travessias(s.supabase, s.user.id)]);
  if (caminhoCompleto(atual, ts) || !podePesar(atual, feitas)) redirect("/caminho");
  const cap = capitulo(atual);

  return (
    <div className="space-y-6">
      <header>
        <Link href="/caminho" className="text-sm text-cinza hover:text-pergaminho">← O Caminho</Link>
        <p className="mt-3 font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">PESAGEM DO CORAÇÃO · PORTA {romano(atual)}</p>
        <h1 className="mt-1 font-titulo text-[2rem] tracking-[0.03em] text-ouro">{cap.nome}</h1>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95">
          Na Sala das Duas Verdades, Anúbis põe o coração num prato e a pena de Maat no outro. Aqui ninguém é reprovado: responda com honestidade, do seu jeito. Quando as três respostas estiverem escritas, a porta se abre.
        </p>
      </header>
      <Pesagem de={atual} perguntas={porta(atual)!.pesagem} ultima={atual === 7} />
    </div>
  );
}
