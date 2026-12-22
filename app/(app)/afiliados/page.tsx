import Link from "next/link";
import { TopoAfiliados } from "@/components/afiliados/TopoAfiliados";
import { CartaoTemplo } from "@/components/templo/CartaoTemplo";
import { BotaoLink } from "@/components/ui/Botao";
import { exigirPrograma } from "@/lib/afiliados/estado";
import { formatarReais } from "@/lib/afiliados/formato";
import { VERSAO_TERMOS } from "@/lib/afiliados/termos";

export const metadata = { title: "Programa de Afiliados" };

export default async function Afiliados() {
  const { s, estado, afiliado } = await exigirPrograma();
  const suspenso = Boolean(afiliado?.suspenso) || s.perfil.suspenso;

  let acao;
  if (!afiliado) {
    acao = estado.aberto ? (
      <BotaoLink href="/afiliados/cadastro" className="w-full py-4! text-center text-[clamp(0.85rem,4vw,1rem)]! tracking-[0.18em]! uppercase">
        Tornar-se afiliado
      </BotaoLink>
    ) : (
      <p className="vidro px-5 py-4 text-center font-leitura text-[1.05rem] text-pergaminho/90 italic">
        Prévia: o programa está fechado para os membros.
      </p>
    );
  } else if (!afiliado.ativo) {
    acao = (
      <div className="vidro space-y-3 px-5 py-4 text-center">
        <p className="font-leitura text-[1.05rem] text-pergaminho/90">Você saiu do programa.</p>
        {estado.aberto && !suspenso && (
          <BotaoLink href="/afiliados/cadastro" variante="sutil">
            Voltar ao programa
          </BotaoLink>
        )}
      </div>
    );
  } else {
    acao = (
      <div className="space-y-3">
        {suspenso ? (
          <p role="status" className="border border-sangue/60 bg-sangue/20 px-4 py-3 text-[0.95rem] text-pergaminho">
            Sua participação está suspensa. Os links não geram comissão e o saldo fica retido enquanto durar a suspensão.
          </p>
        ) : afiliado.termosVersao < VERSAO_TERMOS ? (
          <p role="status" className="border border-ouro/50 bg-sangue/20 px-4 py-3 text-[0.95rem] text-pergaminho">
            Os Termos do Programa mudaram. Leia e aceite para voltar a gerar links.{" "}
            <Link href="/afiliados/termos" className="text-ouro underline underline-offset-4">
              Ler os Termos
            </Link>
          </p>
        ) : !estado.aberto ? (
          <p role="status" className="border border-bronze/50 px-4 py-3 text-[0.95rem] text-pergaminho/90">
            O programa está fechado no momento. Os links continuam abrindo a Shopee, mas compras feitas agora não geram comissão.
          </p>
        ) : null}
        <dl className="vidro grid grid-cols-2 divide-x divide-bronze/40 py-4 text-center">
          <div className="px-2">
            <dt className="font-titulo text-[0.7rem] tracking-[0.14em] text-pergaminho/80 uppercase">Saldo liberado</dt>
            <dd className="mt-1 font-titulo text-[1.35rem] text-ouro">{formatarReais(afiliado.liberado)}</dd>
          </div>
          <div className="px-2">
            <dt className="font-titulo text-[0.7rem] tracking-[0.14em] text-pergaminho/80 uppercase">A confirmar</dt>
            <dd className="mt-1 font-titulo text-[1.35rem] text-pergaminho">{formatarReais(afiliado.aConfirmar)}</dd>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <TopoAfiliados />
      {acao}
      <CartaoTemplo href="/afiliados/como-funciona" arte="/arte/cartoes/como-funciona.webp" titulo="Como funciona">
        Entenda as regras, comissões e boas práticas de divulgação.
      </CartaoTemplo>
      <section aria-labelledby="produtos-afiliacao" className="space-y-4">
        <div className="text-center">
          <h2 id="produtos-afiliacao" className="font-titulo text-[0.85rem] tracking-[0.2em] text-pergaminho uppercase min-[380px]:text-[0.95rem]">
            Produtos disponíveis para afiliação
          </h2>
          <div aria-hidden className="mx-auto mt-3 h-px w-16 bg-ouro/70" />
        </div>
        <CartaoTemplo href="/afiliados/produtos" arte="/arte/cartoes/produtos-fisicos.webp" titulo="Produtos físicos">
          Baralhos, livros, amuletos e mais
        </CartaoTemplo>
      </section>
      {afiliado && (
        <CartaoTemplo href="/afiliados/resultados" arte="/arte/cartoes/resultados.webp" titulo="Meus resultados">
          Acompanhe seus cliques, vendas e comissões
        </CartaoTemplo>
      )}
    </div>
  );
}
