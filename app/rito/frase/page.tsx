import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { PrimeiraFrase } from "@/components/rito/PrimeiraFrase";
import { Painel } from "@/components/ui/Painel";
import { aposLogin } from "@/lib/rito/aposLogin";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Sua frase" };

/** Só mostra a etapa: a frase é gerada no clique (PrimeiraFrase), nunca durante a renderização. */
export default async function Frase() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  // Quem já completou o rito troca a frase em Minha conta, confirmando a senha.
  if (s.perfil.rito_etapa === "completo") redirect("/conta#frase");
  const destino = await aposLogin(s.supabase, s.user);
  // Conta sem codinome (ex.: entrou por outro caminho) não tem frase: segue direto.
  if (!s.perfil.codinome) redirect(destino);

  return (
    <>
      <Etapa titulo="A frase que traz você de volta">Seis palavras para recuperar a conta se você esquecer a senha.</Etapa>
      <Painel>
        <PrimeiraFrase destino={destino} />
      </Painel>
    </>
  );
}
