import Link from "next/link";
import { Painel } from "@/components/ui/Painel";
import { fraseDoDia, listarFrases } from "@/lib/pergaminho/frases";

/** Uma frase por dia, tirada dos livros da Biblioteca, com autor, obra e o trecho exato. */
export function PergaminhoDoDia() {
  const frases = listarFrases();
  if (frases.length === 0) return null;
  const f = fraseDoDia(new Date(), frases);
  return (
    <Painel as="article">
      <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">PERGAMINHO DO DIA</p>
      <blockquote className="mt-2 font-leitura text-xl leading-relaxed text-pergaminho/95 italic">{f.texto}</blockquote>
      <p className="mt-2 text-sm text-cinza">
        — {f.autor}, <cite>{f.obra}</cite> ·{" "}
        <Link href={f.link} className="text-ouro underline-offset-4 hover:underline">Ler no livro</Link>
      </p>
    </Painel>
  );
}
