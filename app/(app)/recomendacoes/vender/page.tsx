import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoLink } from "@/components/ui/Botao";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { PedidoVender } from "@/components/vender/PedidoVender";
import { formatarReais } from "@/lib/afiliados/formato";
import { meusProdutos } from "@/lib/loja/consultas";
import { exigirMembro } from "@/lib/sessao";
import { formatarCnpj } from "@/lib/vender/cnpj";
import { meuCadastro } from "@/lib/vender/consultas";
import { CRITERIOS } from "@/lib/vender/tipos";
import { ehRecorte } from "@/lib/loja/recorte";

export const metadata = { title: "Vender" };

const VOLTAR = <Link href="/recomendacoes" className="inline-block py-1 text-cinza hover:text-pergaminho">← Recomendações</Link>;

export default async function Vender() {
  const s = await exigirMembro();
  const cadastro = await meuCadastro(s.supabase, s.user.id);
  if (cadastro && cadastro.estado !== "aceito") redirect("/recomendacoes/vender/conversa");
  if (!cadastro) {
    const passos = [
      ["Você faz o pedido", "Diz se vende como pessoa ou empresa e conta o que quer vender."],
      ["A curadoria conversa com você", "A conversa é por aqui, com os ADMs da Escola. Eles podem pedir fotos, links ou detalhes."],
      ["A curadoria decide", "O pedido pode ser aceito ou recusado. Só quem é aceito vende."],
      ["Você põe os seus produtos", "Quem compra fala direto com você. O dinheiro não passa pela Escola, e ela não ganha porcentagem."],
    ];
    return (
      <div className="space-y-9">
        {VOLTAR}
        <TopoPagina titulo="Vender aqui" subtitulo="Só vende quem passa pela curadoria da Escola." />
        <ol className="space-y-5">
          {passos.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span aria-hidden className="w-6 shrink-0 font-titulo text-[1.5rem] leading-none text-ouro">{i + 1}</span>
              <div><h2 className="font-titulo text-[1.05rem] text-pergaminho">{t}</h2><p className="mt-1 font-leitura text-[1.15rem] leading-snug text-pergaminho/90">{d}</p></div>
            </li>
          ))}
        </ol>
        <section aria-labelledby="criterios" className="vidro px-5 py-5">
          <h2 id="criterios" className="font-titulo text-[1.05rem] text-ouro">O que a curadoria olha</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 font-leitura text-[1.12rem] leading-snug text-pergaminho/95 marker:text-ouro">{CRITERIOS.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
        <section aria-labelledby="pedido">
          <h2 id="pedido" className="mb-5 font-titulo text-[1.35rem] text-ouro">Seu pedido</h2>
          <PedidoVender nomeInicial={s.perfil.nome_exibicao} />
        </section>
      </div>
    );
  }
  const produtos = await meusProdutos(s.supabase, s.user.id);
  return (
    <div className="space-y-7">
      {VOLTAR}
      <TopoPagina titulo="Meus produtos" subtitulo={cadastro.tipo === "empresa" ? `${cadastro.nome}, CNPJ ${formatarCnpj(cadastro.cnpj!)}` : `Vendidos por ${cadastro.nome}`} />
      <BotaoLink href="/recomendacoes/vender/produto" className="w-full">Pôr um produto</BotaoLink>
      {produtos.length === 0 ? <p className="text-center font-leitura text-lg text-cinza">A curadoria aceitou você. Ponha o primeiro produto.</p> : (
        <ul className="space-y-3">
          {produtos.map((p) => (
            <li key={p.id}>
              <Link href={`/recomendacoes/vender/produto?id=${p.id}`} className="vidro flex items-center gap-4 p-3 transition-colors hover:border-ouro/50!">
                <span className="loja-imagem h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.imagens[0] && <img src={p.imagens[0]} alt="" className={`h-full w-full ${ehRecorte(p.imagens[0]) ? "object-contain p-1" : "object-cover"}`} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-titulo leading-snug text-pergaminho">{p.nome}</span>
                  <span className={`text-sm ${p.barrado ? "text-[#e9a297]" : "text-cinza"}`}>{p.barrado ? "Tirado do ar pela curadoria" : p.publicado ? "Na vitrine" : "Guardado, sem publicar"}{p.preco_centavos ? `, ${formatarReais(p.preco_centavos)}` : ""}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-x-7 gap-y-1 border-t border-bronze/20 pt-4">
        <Link href="/recomendacoes/vender/cadastro" className="py-2 text-ouro underline-offset-4 hover:underline">{cadastro.tipo === "pessoa" ? "Mudar o nome ou vender como empresa" : "Mudar o cadastro"}</Link>
        <Link href="/recomendacoes/vender/conversa" className="py-2 text-ouro underline-offset-4 hover:underline">Conversa com a curadoria</Link>
      </div>
    </div>
  );
}
