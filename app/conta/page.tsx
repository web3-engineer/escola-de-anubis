import { redirect } from "next/navigation";
import { ApagarConta } from "@/components/perfil/ApagarConta";
import { Digitais } from "@/components/perfil/Digitais";
import { FraseRecuperacao } from "@/components/perfil/FraseRecuperacao";
import { BotaoSair } from "@/components/perfil/BotaoSair";
import { TrocarSenha } from "@/components/perfil/TrocarSenha";
import { Painel } from "@/components/ui/Painel";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Minha conta" };

/** Sair, trocar a senha ou apagar a conta, para qualquer pessoa logada (inclusive quem ainda não terminou o rito). */
export default async function Conta() {
  const s = await obterSessao();
  if (!s) redirect("/");
  // Só a data: o hash da frase fica no servidor.
  const { data: frase } = s.perfil.codinome
    ? await criarClienteAdmin().from("recuperacao_frases").select("criada_em").eq("user_id", s.user.id).maybeSingle()
    : { data: null };
  const { count: afiliado } = await s.supabase.from("afiliados").select("id", { count: "exact", head: true }).eq("user_id", s.user.id);
  return (
    <main className="relative z-10 mx-auto max-w-xl space-y-8 px-6 py-14">
      <h1 className="font-titulo text-[1.9rem] tracking-[0.04em] text-ouro">Minha conta</h1>
      {s.perfil.codinome && <p className="text-cinza">Você entra com: <span className="text-pergaminho">{s.perfil.codinome}</span></p>}
      <BotaoSair />
      {s.perfil.codinome && (
        <Painel>
          <h2 className="mb-4 font-titulo text-[1.1rem] text-ouro">Trocar senha</h2>
          <TrocarSenha codinome={s.perfil.codinome} />
        </Painel>
      )}
      {s.perfil.codinome && (
        <div id="frase" className="scroll-mt-6">
          <Painel>
            <h2 className="mb-4 font-titulo text-[1.1rem] text-ouro">Frase de recuperação</h2>
            <FraseRecuperacao geradaEm={frase?.criada_em} />
          </Painel>
        </div>
      )}
      {process.env.NEXT_PUBLIC_PASSKEY === "1" && (
        <Painel>
          <h2 className="mb-4 font-titulo text-[1.1rem] text-ouro">Entrar com digital</h2>
          <Digitais />
        </Painel>
      )}
      <Painel className="border-brasa/40">
        <h2 className="mb-2 font-titulo text-[1.1rem] text-brasa">Apagar conta</h2>
        <ApagarConta afiliado={(afiliado ?? 0) > 0} suspenso={s.perfil.suspenso} />
      </Painel>
    </main>
  );
}
