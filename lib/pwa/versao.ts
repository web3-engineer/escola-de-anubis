/** Identifica o deployment que gerou a página ou respondeu à verificação. */
export function versaoDoServidor() {
  return process.env.VERCEL_URL || process.env.VERCEL_GIT_COMMIT_SHA || "local";
}
