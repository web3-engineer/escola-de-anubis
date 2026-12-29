import { gravarTrecho, type DepVoz } from "./servir";
import type { Motor } from "./motor";
import { VOZ_PADRAO } from "./vozes";

/** Um livro da Escola, só com o que a voz lê. */
export type LivroParaGravar = { obra: string; idioma: string; capitulos: { ancora: string; texto: string }[][] };

export type DepMadrugada = {
  livros: () => Promise<LivroParaGravar[]>;
  motores: Motor[];
  audios: { tem: (chave: string) => Promise<boolean>; guardar: DepVoz["audios"]["guardar"] };
  /** Alguém está esperando a voz agora? */
  ocupado: () => Promise<boolean>;
  temEspaco: () => Promise<boolean>;
  agora: () => Date;
  /** O serviço vai sair. */
  parar: () => boolean;
  esperar: () => Promise<void>;
};

/** Da meia-noite às 6h de Brasília (3h às 9h UTC), quando quase ninguém ouve. */
export const ehMadrugada = (d: Date) => d.getUTCHours() >= 3 && d.getUTCHours() < 9;
/** Tantas falhas seguidas querem dizer que o motor está fora, e não que um trecho é ruim. */
const DESISTE = 5;

/**
 * Grava, na voz padrão, os trechos dos livros da Escola que ninguém ouviu ainda. O capítulo 1 de todos vem antes do 2 de
 * qualquer um: desde a primeira noite, quem abre um livro já ouve sem esperar. O que já está no disco é pulado.
 */
export async function gravarMadrugada(dep: DepMadrugada): Promise<{ gravados: number; falhas: number; acabou: boolean }> {
  const livros = await dep.livros();
  const motores = dep.motores.filter((m) => m.fiel).map((m): Motor => ({
    ...m,
    // Uma fala por vez no motor: quem está ouvindo passa na frente, até no meio de um trecho longo.
    falar: async (...a) => {
      while (!dep.parar() && (await dep.ocupado())) await dep.esperar();
      if (dep.parar()) throw new Error("parou no meio");
      return m.falar(...a);
    },
  }));
  let gravados = 0;
  let falhas = 0;
  let seguidas = 0;
  const maior = Math.max(0, ...livros.map((l) => l.capitulos.length));
  for (let n = 0; n < maior; n++)
    for (const l of livros)
      for (const t of l.capitulos[n] ?? []) {
        const r = await gravarTrecho({ obra: l.obra, ancora: t.ancora, texto: t.texto, idioma: l.idioma, voz: VOZ_PADRAO }, {
          motores,
          audios: dep.audios,
          podeGravar: async () => !dep.parar() && ehMadrugada(dep.agora()) && (await dep.temEspaco()),
        });
        if (r === "agora não" || dep.parar()) return { gravados, falhas, acabou: false };
        if (r === "gravado") {
          gravados++;
          seguidas = 0;
        } else if (r === "falhou") {
          falhas++;
          if (++seguidas >= DESISTE) return { gravados, falhas, acabou: false };
        }
      }
  return { gravados, falhas, acabou: falhas === 0 };
}
