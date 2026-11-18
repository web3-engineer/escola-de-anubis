import { redirect } from "next/navigation";
import { ApagarConta } from "@/components/perfil/ApagarConta";
import { BotaoSair } from "@/components/perfil/BotaoSair";
import { Painel } from "@/components/ui/Painel";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Minha conta" };

/** Sair ou apagar a conta, para qualquer pessoa logada (inclusive quem ainda não terminou o rito). */
export default async function Conta() {
  const s = await obterSessao();
  if (!s) redirect("/");
  return (
    <main className="relative z-10 mx-auto max-w-xl space-y-8 px-6 py-14">
      <h1 className="font-titulo text-[1.9rem] tracking-[0.04em] text-ouro">Minha conta</h1>
      <p className="text-cinza">{s.user.email}</p>
      <BotaoSair />
      <Painel className="border-brasa/40">
        <h2 className="mb-2 font-titulo text-[1.1rem] text-brasa">Apagar conta</h2>
        <ApagarConta />
      </Painel>
    </main>
  );
}
