import { redirect } from "next/navigation";
import { PrimeiraFrase } from "@/components/rito/PrimeiraFrase";
import { Painel } from "@/components/ui/Painel";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { podeGerarAgora, temFrase } from "@/lib/rito/fraseInicial.servidor";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Sua frase" };

/** Só mostra a etapa: a frase é gerada no clique (PrimeiraFrase), nunca durante a renderização. */
export default async function Frase() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  const completo = s.perfil.rito_etapa === "completo";
  // Fora da janela da conta nova, a frase se troca em Minha conta, confirmando a senha.
  if (completo && s.perfil.codinome && !(await podeGerarAgora(s))) redirect("/conta#frase");
  const destino = completo ? "/rito/instalar" : destinoPorEtapa(s.perfil.rito_etapa);
  // Conta sem codinome (ex.: entrou por outro caminho) não tem frase.
  if (!s.perfil.codinome) redirect(destino);

  return (
    <Painel className="mx-auto max-w-md">
      <header className="mb-7 text-center">
        <h1 className="font-titulo text-[1.5rem] leading-snug tracking-[0.03em] text-ouro">A chave que traz você de volta</h1>
        <p className="mt-3 font-leitura text-lg leading-snug text-pergaminho/95 italic">Seis palavras para recuperar a conta se você esquecer a senha.</p>
      </header>
      <PrimeiraFrase destino={destino} jaTem={(await temFrase(s.user.id)) === true} />
    </Painel>
  );
}
