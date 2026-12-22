"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ComoInstalar } from "@/components/pwa/ComoInstalar";
import { Cartao } from "@/components/rito/Cartao";
import { avisarInstalar } from "@/lib/avisos/instalar";
import { pedirInstalacao, useInstalar } from "@/lib/pwa/instalar";
import { MARCO } from "@/lib/rito/cena";

/** O último passo do rito: levar a Escola na tela inicial. Quem não quiser encontra o convite nas notificações, sem insistência. */
export function RitoInstalar() {
  const router = useRouter();
  const estado = useInstalar();
  const [ocupado, setOcupado] = useState(false);
  const [recusou, setRecusou] = useState(false);
  const [jaEraApp, setJaEraApp] = useState<boolean>();
  if (estado !== null && jaEraApp === undefined) setJaEraApp(estado === "instalado");
  // Quem já abriu a Escola pelo app não precisa deste passo.
  useEffect(() => {
    if (jaEraApp) router.replace("/templo");
  }, [jaEraApp, router]);
  if (estado === null || jaEraApp) return null;

  async function entrar() {
    setOcupado(true);
    // O convite nas notificações é um extra: se a rede falhar, a pessoa entra do mesmo jeito.
    if (estado !== "instalado") await avisarInstalar().catch(() => {});
    router.push("/templo");
  }

  if (estado === "instalado") {
    return <Cartao chave="instalado" titulo="A Escola agora vai com você" ajuda="Ela está entre os seus aplicativos." acesas={MARCO.selo} ocupado={ocupado} rotulo="Entrar no Templo" aoSeguir={entrar} />;
  }
  if (estado === "pronto" && !recusou) {
    return (
      <Cartao
        chave="pronto"
        titulo="Leve a Escola com você"
        ajuda="Como um app: abre em tela cheia, direto da sua tela inicial."
        acesas={MARCO.selo}
        ocupado={ocupado}
        rotulo="Instalar a Escola"
        aoSeguir={async () => {
          setOcupado(true);
          const aceitou = await pedirInstalacao().catch(() => false);
          setOcupado(false);
          if (!aceitou) setRecusou(true);
        }}
      >
        <AgoraNao ocupado={ocupado} aoTocar={entrar} />
      </Cartao>
    );
  }
  if (recusou) {
    return <Cartao chave="depois" titulo="Sem pressa" ajuda="O convite para instalar fica nas suas notificações, para quando quiser." acesas={MARCO.selo} ocupado={ocupado} rotulo="Entrar no Templo" aoSeguir={entrar} />;
  }
  return (
    <Cartao chave="como" titulo="Leve a Escola com você" ajuda="Como um app: abre em tela cheia, direto da sua tela inicial." acesas={MARCO.selo} ocupado={ocupado} rotulo="Entrar no Templo" aoSeguir={entrar}>
      <ComoInstalar estado={estado} />
      <p className="mt-5 text-[0.95rem] text-cinza">Se preferir deixar para depois, este passo a passo fica nas suas notificações.</p>
    </Cartao>
  );
}

function AgoraNao({ ocupado, aoTocar }: { ocupado: boolean; aoTocar: () => void }) {
  return (
    <p className="text-center">
      <button type="button" disabled={ocupado} onClick={aoTocar} className="px-4 py-2 font-leitura text-lg text-pergaminho/90 underline underline-offset-4 hover:text-ouro">
        Agora não
      </button>
    </p>
  );
}
