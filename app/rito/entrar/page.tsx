import Link from "next/link";
import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormEntrar } from "@/components/rito/FormEntrar";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ criada?: string }> }) {
  const s = await obterSessao();
  if (s) redirect(s.perfil.papel === "admin" && !s.perfil.suspenso && s.perfil.rito_etapa !== "completo" ? "/admin" : destinoPorEtapa(s.perfil.rito_etapa));
  const { criada } = await searchParams;
  return (
    <>
      <Etapa titulo="Quem atravessa">Entre com o seu codinome e a sua senha.</Etapa>
      <FormEntrar aviso={criada ? "Sua credencial foi selada. Entre com ela para continuar o rito." : undefined} />
      <p className="mt-6 text-center text-sm">
        <Link href="/rito/recuperar" className="text-pergaminho/80 underline underline-offset-4 hover:text-ouro">
          Esqueci a senha ou o codinome
        </Link>
      </p>
    </>
  );
}
