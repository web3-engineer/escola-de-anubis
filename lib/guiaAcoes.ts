"use server";

import { cookies } from "next/headers";
import { GUIA_VISTO } from "./guia";

/**
 * A página de boas-vindas apareceu de verdade: o Templo passa a abrir direto neste aparelho.
 * Tem de ser uma ação do servidor: só ela faz o navegador esquecer o desvio que o menu já tinha buscado e guardado.
 */
export async function marcarGuiaVisto() {
  const c = await cookies();
  if (c.has(GUIA_VISTO)) return;
  c.set(GUIA_VISTO, "1", { maxAge: 400 * 86400, path: "/", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
}
