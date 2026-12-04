import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { OfertaDigital } from "@/components/rito/OfertaDigital";
import { MostrarFrase } from "@/components/rito/MostrarFrase";
import { Seguir } from "@/components/rito/Seguir";
import { Painel } from "@/components/ui/Painel";
import { aposLogin } from "@/lib/rito/aposLogin";
import { gerarFraseInicial } from "@/lib/rito/recuperar";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Sua frase" };

export default async function Frase() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  const destino = await aposLogin(s.supabase, s.user);
  // Conta sem codinome (ex.: entrou por outro caminho) não tem frase: segue direto.
  if (!s.perfil.codinome) redirect(destino);

  const { frase, jaTem } = await gerarFraseInicial();
  return (
    <>
      <Etapa titulo="A frase que traz você de volta">
        Seis palavras para recuperar a conta se você esquecer a senha. Anote em lugar seguro: elas aparecem só desta vez.
      </Etapa>
      <Painel>
        {frase ? (
          <div className="space-y-8">
            <MostrarFrase frase={frase} seguir={{ href: destino }} />
            <OfertaDigital />
          </div>
        ) : (
          <div className="space-y-6 text-center">
            <p className="font-leitura text-lg text-pergaminho/95">
              {jaTem ? "Sua frase já foi gerada. Se não anotou, gere outra em Minha conta." : "Não consegui gerar sua frase agora; gere em Minha conta."}
            </p>
            <Seguir href={destino} />
          </div>
        )}
      </Painel>
    </>
  );
}
