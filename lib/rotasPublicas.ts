/** Rotas abertas a quem não está logado. Caminho exato: "/rito/frase" ou "/rito/nascimento" continuam exigindo sessão. */
const PUBLICAS = new Set(["/", "/rito", "/rito/convite", "/rito/credencial", "/rito/entrar", "/rito/recuperar", "/offline", "/sw-desligar"]);

/** O proxy deixa passar sem sessão. /api/cron/* é chamado pelo agendador, sem sessão: cada rota confere o próprio CRON_SECRET. */
export function rotaPublica(caminho: string): boolean {
  return PUBLICAS.has(caminho) || caminho.startsWith("/api/cron/");
}
