import Link from "next/link";
import { CartaoFicha } from "@/components/alquimia/CartaoFicha";
import { Regras } from "@/components/alquimia/Regras";
import { Editor } from "@/components/forum/Editor";
import { Feed } from "@/components/forum/Feed";
import { exigirAlquimia } from "@/lib/alquimia/acesso";
import { listarFichas } from "@/lib/alquimia/fichas";
import { carregarFeed } from "@/lib/forum/consultas";

export const metadata = { title: "Sala A · Alquimia" };

export default async function SalaA() {
  const s = await exigirAlquimia("a");
  const fichas = listarFichas("a");
  const cadernos = await carregarFeed(s, { espaco: "alquimia_a" });
  return (
    <div>
      <Link href="/alquimia" className="text-sm text-cinza hover:text-pergaminho">← Alquimia</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[1.9rem] tracking-[0.03em] text-ouro">Sala A: Plantas, Óleos e Essências</h1>
      <Regras sala="a" />
      <h2 className="mb-3 font-titulo text-[1.1rem] tracking-[0.05em] text-ouro">Fichas</h2>
      {fichas.length ? (
        <ul className="mb-10 grid gap-3 sm:grid-cols-2">{fichas.map((f) => <li key={f.slug}><CartaoFicha f={f} /></li>)}</ul>
      ) : (
        <p className="mb-10 font-leitura text-lg text-cinza italic">Em preparação: as fichas desta sala aguardam a revisão do cuidador da Escola.</p>
      )}
      <h2 className="mb-3 font-titulo text-[1.1rem] tracking-[0.05em] text-ouro">Cadernos de pesquisa</h2>
      <Feed posts={cadernos} espaco="alquimia_a" vazio="Nenhum caderno ainda." />
      <details className="mt-8">
        <summary className="cursor-pointer font-titulo text-sm tracking-[0.12em] text-ouro">ESCREVER UM CADERNO</summary>
        <div className="mt-4"><Editor userId={s.user.id} espaco="alquimia_a" tipos={["caderno"]} /></div>
      </details>
    </div>
  );
}
