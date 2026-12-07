"use client";

import { useActionState, useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { cancelarConviteMembro, gerarConviteMembro, type EstadoConvite } from "@/lib/convites/acoes";
import { linkDoConvite } from "@/lib/convites/link";

export type ConviteDoMembro = {
  codigo: string;
  nota: string | null;
  estado: "usado" | "cancelado" | "expirado" | "esperando";
  expira_em: string | null;
  usado_em: string | null;
};

const diaMes = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
const data = (iso: string | null) => (iso ? diaMes.format(new Date(iso)) : "");

function rotuloEstado(c: ConviteDoMembro): string {
  if (c.estado === "usado") return `Usado em ${data(c.usado_em)}`;
  if (c.estado === "cancelado") return "Cancelado";
  if (c.estado === "expirado") return `Expirou em ${data(c.expira_em)}`;
  return c.expira_em ? `Esperando uso até ${data(c.expira_em)}` : "Esperando uso";
}

function BotaoCopiar({ link }: { link: string }) {
  const [estado, setEstado] = useState<"pronto" | "copiado" | "manual">("pronto");
  if (estado === "manual") {
    return <span className="basis-full font-titulo text-sm tracking-[0.06em] break-all text-ouro select-all">{link}</span>;
  }
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(link);
          setEstado("copiado");
        } catch {
          // Navegador sem permissão para copiar: mostra o link para a pessoa copiar à mão.
          setEstado("manual");
        }
      }}
      className="text-sm text-ouro underline-offset-4 hover:underline"
    >
      {estado === "copiado" ? "Link copiado" : "Copiar link"}
    </button>
  );
}

function BotaoCancelar({ codigo }: { codigo: string }) {
  const [cancelando, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={cancelando}
      onClick={() => iniciar(() => cancelarConviteMembro(codigo))}
      className="text-sm text-cinza hover:text-brasa disabled:opacity-60"
    >
      Cancelar
    </button>
  );
}

/** Saldo do ano, formulário para gerar convite e a lista dos convites do membro (sem quem usou). */
export function MeusConvites({
  restantes,
  ano,
  convites,
  origem,
  suspenso = false,
}: {
  restantes: number;
  ano: number;
  convites: ConviteDoMembro[];
  /** Endereço do site, vindo do servidor: o link não depende de `location` (a página também renderiza no servidor). */
  origem: string;
  suspenso?: boolean;
}) {
  const [estado, agir, gerando] = useActionState<EstadoConvite, FormData>(gerarConviteMembro, {});
  // O destaque do convite recém-criado some se ele deixar de esperar uso (cancelado ou usado).
  const novo = estado.codigo && !convites.some((c) => c.codigo === estado.codigo && c.estado !== "esperando") ? estado.codigo : null;
  return (
    <div className="space-y-8">
      <Painel>
        <p className="font-leitura text-lg text-pergaminho">
          {suspenso
            ? "Sua conta está suspensa. Enquanto isso, você não pode convidar e os seus convites não valem."
            : restantes > 0
              ? `${restantes === 1 ? "Resta" : "Restam"} ${restantes} de 12 convites em ${ano}.`
              : `Seus 12 convites de ${ano} estão em uso. Um convite que expirar ou for cancelado sem uso volta para você, e os 12 renovam em 1º de janeiro.`}
        </p>
        {!suspenso && restantes > 0 && (
          <p className="mt-1 font-leitura text-base text-cinza italic">Cada convite vale 14 dias. O que expirar ou for cancelado sem uso volta para você.</p>
        )}
        {!suspenso && restantes > 0 && (
          <form action={agir} className="mt-6 grid items-end gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <Rotulo htmlFor="nota">Para quem (só você vê)</Rotulo>
              <Entrada id="nota" name="nota" maxLength={120} placeholder="Ex.: Ana, do grupo de estudos" />
            </div>
            <Botao type="submit" disabled={gerando}>Gerar convite</Botao>
          </form>
        )}
        {estado.erro && <div className="mt-4"><Erro>{estado.erro}</Erro></div>}
        {novo && !suspenso && (
          <div className="mt-6 border border-ouro/50 bg-sangue/20 p-4" role="status">
            <p className="font-leitura text-base text-pergaminho">Convite criado. Mande este link para a pessoa:</p>
            <p className="mt-2 font-titulo text-sm tracking-[0.06em] break-all text-ouro select-all">{linkDoConvite(origem, novo)}</p>
            <div className="mt-3"><BotaoCopiar link={linkDoConvite(origem, novo)} /></div>
          </div>
        )}
      </Painel>
      {convites.length > 0 && (
        <section aria-labelledby="convites-lista">
          <h2 id="convites-lista" className="font-titulo text-[0.78rem] tracking-[0.25em] text-pergaminho uppercase">Seus convites</h2>
          <ul className="mt-3 divide-y divide-bronze/20 border-y border-bronze/20">
            {convites.map((c) => (
              <li key={c.codigo} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-leitura text-base text-pergaminho">{c.nota ?? "Sem nota"}</p>
                  <p className="text-sm text-cinza">{rotuloEstado(c)}</p>
                </div>
                {c.estado === "esperando" && !suspenso && (
                  <span className="flex flex-wrap items-center gap-4">
                    <BotaoCopiar link={linkDoConvite(origem, c.codigo)} />
                    <BotaoCancelar codigo={c.codigo} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
