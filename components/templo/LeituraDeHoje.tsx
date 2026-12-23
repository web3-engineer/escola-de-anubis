import Link from "next/link";
import { Losango } from "@/components/caminho/Losango";

/** O passo de estudo de quem está em dia com a Escola: algumas páginas do próprio livro. */
export function LeituraDeHoje({ feita, marcar, erro }: { feita: boolean; marcar: (feita: boolean) => void; erro?: string }) {
  return (
    <>
      <h3 className="font-titulo text-[1.1rem] text-ouro">A leitura de hoje</h3>
      <p className="mt-0.5 font-leitura text-[1.05rem] text-pergaminho/85 italic">Você está em dia com os estudos da Escola. Hoje, bastam algumas páginas.</p>
      <div className="mt-2 flex gap-2 py-2">
        <Losango marcada={feita} rotulo="Li algumas páginas hoje" aoTocar={() => marcar(!feita)} />
        <div className="min-w-0 flex-1 pt-1.5">
          <p className={`font-leitura text-lg leading-snug transition-colors ${feita ? "text-cinza" : "text-pergaminho/95"}`}>Li algumas páginas hoje</p>
          <p className="text-sm text-cinza">O seu livro está logo abaixo, ou <Link href="/biblioteca" className="text-ouro underline-offset-4 hover:underline">escolha outro na Biblioteca</Link>.</p>
        </div>
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-[#e9a297]">{erro}</p>}
    </>
  );
}
