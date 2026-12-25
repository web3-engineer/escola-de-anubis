import Link from "next/link";
import { exigirAdmin } from "@/lib/sessao";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const s = await exigirAdmin();
  return <div className="relative z-10 mx-auto min-h-dvh w-full max-w-4xl px-5 pt-[calc(2rem+env(safe-area-inset-top))] pb-16 md:px-10">
    {/* O botão de tema fica fixo no canto: nas telas em que ele cairia em cima do link, o cabeçalho abre espaço. */}
    <header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-bronze/25 pb-4 max-md:pl-12 md:max-[1060px]:pr-24">
      <Link href="/admin" className="font-titulo text-lg text-ouro">Escola de Anúbis</Link>
      <Link href={s.perfil.rito_etapa === "completo" ? "/templo" : "/rito/nascimento"} className="text-sm text-ouro hover:underline">{s.perfil.rito_etapa === "completo" ? "Voltar à Escola" : "Continuar meu rito"}</Link>
    </header>
    {children}
  </div>;
}
