import Link from "next/link";
import { VoltarAfiliados } from "@/components/afiliados/Voltar";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { exigirPrograma } from "@/lib/afiliados/estado";
import { formatarReais } from "@/lib/afiliados/formato";

export const metadata = { title: "Como funciona · Afiliados" };

export default async function ComoFunciona() {
  const { estado } = await exigirPrograma();
  const passos = [
    { titulo: "Entre no programa", texto: "Leia os Termos, aceite e informe seu nome completo, CPF e uma chave Pix em seu nome." },
    { titulo: "Gere o seu link", texto: "Em Produtos físicos, escolha um produto e copie o seu link. Ele é só seu: é por ele que a venda chega até você." },
    { titulo: "A pessoa compra pela Shopee", texto: `O link abre uma página da Escola com o produto e leva à Shopee. Toda a compra feita a partir dele conta: você recebe ${estado.porcentagem}% da comissão que a Shopee paga à Escola.` },
    { titulo: "A venda é confirmada", texto: "A comissão fica a confirmar até o pedido ser concluído na Shopee. Cancelamentos, devoluções e fraudes não geram comissão." },
    { titulo: "Você recebe por Pix", texto: `Uma vez por mês, quando o saldo liberado chega a ${formatarReais(estado.minimoCentavos)}, a Escola envia o valor para a sua chave Pix.` },
  ];
  return (
    <div className="space-y-8">
      <VoltarAfiliados />
      <TopoPagina titulo="Como funciona" subtitulo="Do link à comissão, em cinco passos." />
      <ol className="space-y-4">
        {passos.map((p, i) => (
          <li key={p.titulo} className="vidro flex gap-4 px-5 py-4">
            <span aria-hidden className="font-titulo text-[1.6rem] leading-none text-ouro">{i + 1}</span>
            <div>
              <h2 className="font-titulo text-[0.95rem] tracking-[0.12em] text-pergaminho uppercase">{p.titulo}</h2>
              <p className="mt-1 font-leitura text-[1.05rem] leading-snug text-pergaminho/90">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="space-y-2 border-t border-bronze/20 pt-5 text-[0.95rem] leading-relaxed text-cinza">
        <p>Boas práticas: fale do produto com honestidade, compartilhe com quem tem interesse e nunca se apresente como a Escola. Spam, anúncios com o nome da Escola e sites de cupons sem autorização são proibidos.</p>
        <p>
          As regras completas estão nos{" "}
          <Link href="/afiliados/termos" className="text-ouro underline underline-offset-4">
            Termos do Programa
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
