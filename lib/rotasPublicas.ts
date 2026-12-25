/** Rotas abertas a quem não está logado. Caminho exato: "/rito/frase" ou "/rito/nascimento" continuam exigindo sessão. */
const PUBLICAS = new Set(["/", "/rito", "/rito/convite", "/rito/credencial", "/rito/entrar", "/rito/recuperar", "/offline", "/sw-desligar", "/terra", "/livros", "/api/ressonancia", "/api/ressonancia/quadro"]);

/**
 * O proxy deixa passar sem sessão. /api/cron/* é chamado pelo agendador, sem sessão: cada rota confere o próprio CRON_SECRET.
 * /terra e /livros são o que se compartilha: a música da Terra inteira e o começo de cada livro da Escola.
 * /a/<codigo>/<ref> é o link público dos afiliados, aberto por quem recebe o link fora da Escola.
 */
export function rotaPublica(caminho: string): boolean {
  return PUBLICAS.has(caminho) || caminho.startsWith("/api/cron/") || caminho.startsWith("/a/") || /^\/livros\/[a-z0-9-]+$/.test(caminho) || /^\/api\/ressonancia\/faixa\/\d+$/.test(caminho);
}
