import { Ankh } from "@/components/ornamentos/Ankh";

export const metadata = { title: "Sem conexão" };
export const dynamic = "force-static";

export default function Offline() {
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Ankh tamanho={40} className="text-ouro" />
      <h1 className="mt-6 font-titulo text-[1.8rem] tracking-[0.05em] text-ouro">Sem conexão</h1>
      <p className="mt-3 max-w-[38ch] font-leitura text-xl text-pergaminho/95 italic">
        O Oráculo e o Fórum precisam de internet. O seu Selo e os textos da Biblioteca que você já abriu continuam aqui.
      </p>
      {/* O service worker mostra esta tela no endereço pedido: "?" abre de novo a mesma página. */}
      <a href="?" className="mt-8 flex min-h-11 items-center border border-bronze/60 px-6 font-titulo text-sm tracking-[0.1em] text-ouro hover:bg-sangue/40">TENTAR DE NOVO</a>
      {/* <a> de propósito: offline, o roteador do Next não consegue buscar a página; o service worker serve a cópia guardada. */}
      {/* eslint-disable @next/next/no-html-link-for-pages */}
      <div className="mt-8 flex gap-6 font-titulo text-sm tracking-[0.1em]">
        <a href="/selo" className="text-ouro hover:underline">MEU SELO</a>
        <a href="/biblioteca" className="text-ouro hover:underline">BIBLIOTECA</a>
      </div>
      {/* eslint-enable @next/next/no-html-link-for-pages */}
    </main>
  );
}
