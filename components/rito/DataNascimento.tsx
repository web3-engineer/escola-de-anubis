"use client";

import { useState } from "react";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
type Partes = { dia: string; mes: string; ano: string };

/** Três listas acessíveis que também abrem como rodas nos celulares que as oferecem. */
export function DataNascimento({ inicial, aoMudar }: { inicial: string; aoMudar: (data: string) => void }) {
  const [partes, setPartes] = useState<Partes>(() => {
    const [ano = "", mes = "", dia = ""] = inicial.split("-");
    return { dia, mes, ano };
  });
  const anoAtual = new Date().getFullYear();
  const dias = partes.mes && partes.ano ? new Date(Date.UTC(Number(partes.ano), Number(partes.mes), 0)).getUTCDate() : 31;

  function mudar(campo: keyof Partes, valor: string) {
    const proximo = { ...partes, [campo]: valor };
    if (proximo.ano && proximo.mes && Number(proximo.dia) > new Date(Date.UTC(Number(proximo.ano), Number(proximo.mes), 0)).getUTCDate()) proximo.dia = "";
    setPartes(proximo);
    aoMudar(proximo.ano && proximo.mes && proximo.dia ? `${proximo.ano}-${proximo.mes}-${proximo.dia}` : "");
  }

  return (
    <div className="nascimento-data" role="group" aria-label="Data de nascimento">
      <label htmlFor="nascimento-dia">Dia<select id="nascimento-dia" data-foco value={partes.dia} onChange={(e) => mudar("dia", e.target.value)}><option value="">Dia</option>{Array.from({ length: dias }, (_, i) => String(i + 1).padStart(2, "0")).map((dia) => <option key={dia} value={dia}>{dia}</option>)}</select></label>
      <label htmlFor="nascimento-mes">Mês<select id="nascimento-mes" value={partes.mes} onChange={(e) => mudar("mes", e.target.value)}><option value="">Mês</option>{MESES.map((mes, i) => <option key={mes} value={String(i + 1).padStart(2, "0")}>{mes}</option>)}</select></label>
      <label htmlFor="nascimento-ano">Ano<select id="nascimento-ano" value={partes.ano} onChange={(e) => mudar("ano", e.target.value)}><option value="">Ano</option>{Array.from({ length: anoAtual - 1899 }, (_, i) => anoAtual - i).map((ano) => <option key={ano} value={ano}>{ano}</option>)}</select></label>
    </div>
  );
}
