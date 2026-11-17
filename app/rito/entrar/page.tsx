import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormEntrar } from "@/components/rito/FormEntrar";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const s = await obterSessao();
  if (s) redirect(destinoPorEtapa(s.perfil.rito_etapa));
  const { erro } = await searchParams;
  return (
    <>
      <Etapa n={2} titulo="Quem atravessa">
        Entre com o seu e-mail ou com a sua conta Google. Se já é da casa, é por aqui também.
      </Etapa>
      <FormEntrar erroInicial={erro === "link" ? "O link expirou ou já foi usado. Peça outro." : undefined} />
    </>
  );
}
