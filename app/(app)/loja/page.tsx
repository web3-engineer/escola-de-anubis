import { Vitrine } from "@/components/loja/Vitrine";
import { produtosPublicados } from "@/lib/loja/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Loja" };

export default async function Loja({ searchParams }: { searchParams: Promise<{ produto?: string }> }) {
  const s = await exigirMembro();
  const [{ produto }, produtos] = await Promise.all([searchParams, produtosPublicados(s.supabase)]);
  return (
    <div className="loja-pagina space-y-9">
      <header className="loja-hero vidro relative overflow-hidden px-7 py-10 sm:px-10 sm:py-14">
        <div className="loja-selo" aria-hidden="true"><span>✧</span></div>
        <div className="relative max-w-xl">
          <p className="font-titulo text-xs tracking-[.2em] text-bronze">ESCOLA DE ANÚBIS</p>
          <h1 className="mt-3 font-titulo text-[clamp(2.3rem,7vw,4rem)] leading-none text-ouro">A Loja</h1>
          <p className="mt-5 max-w-[34ch] font-leitura text-xl leading-snug text-pergaminho/90">Boas compras</p>
        </div>
      </header>
      <Vitrine key={produto ?? "vitrine"} produtos={produtos} produtoInicial={produto} />
      <p className="border-t border-bronze/20 pt-5 text-sm leading-relaxed text-cinza">Os links levam a lojas parceiras, como a Shopee. Preços, disponibilidade e entrega são informados no anúncio de cada loja. A Escola pode receber uma comissão pelas compras feitas através destes links.</p>
    </div>
  );
}
