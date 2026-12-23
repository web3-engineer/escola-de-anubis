import "server-only";
import { obterSessao } from "@/lib/sessao";

/** Quem pode enviar: membro com o rito completo e conta ativa. Para rotas de API (sem redirecionar). */
export async function membroDaApi() {
  const s = await obterSessao();
  return s && s.perfil.rito_etapa === "completo" && !s.perfil.suspenso ? s : null;
}
export const NEGADO = () => Response.json({ erro: "Entre na Escola para continuar." }, { status: 401 });
