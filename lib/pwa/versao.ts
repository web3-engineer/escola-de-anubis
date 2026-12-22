/** Identifica a publicação que gerou a página ou respondeu à verificação (o commit, gravado na imagem pelo Dockerfile). */
export function versaoDoServidor() {
  return process.env.APP_VERSAO || "local";
}
