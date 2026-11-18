// Configura o Auth do projeto Supabase de produção pela Management API, mexendo só nos campos abaixo.
// O config.toml vale só para o Supabase local; este script faz o equivalente na nuvem.
//
// Uso:
//   SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... SITE_URL=https://seu-dominio node scripts/supabase-producao.mjs
//   (opcional) GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=...  → liga o login com Google
//   --ver  → só mostra o que seria enviado (sem token, sem segredos)
import { readFileSync } from "node:fs";

const ver = process.argv.includes("--ver");
const { SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_REF: ref, SITE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

const faltando = [!ver && !token && "SUPABASE_ACCESS_TOKEN", !ref && !ver && "SUPABASE_PROJECT_REF", !SITE_URL && "SITE_URL"].filter(Boolean);
if (faltando.length) {
  console.error(`Faltam variáveis: ${faltando.join(", ")}`);
  process.exit(1);
}

const site = SITE_URL.replace(/\/+$/, "");
if (!/^https:\/\//.test(site)) {
  console.error("SITE_URL precisa começar com https://");
  process.exit(1);
}

const modelo = readFileSync(new URL("../supabase/templates/link-magico.html", import.meta.url), "utf8");
const assunto = "Seu link de entrada na Escola de Anúbis";

const corpo = {
  site_url: site,
  uri_allow_list: `${site}/**`,
  disable_signup: false,
  mailer_autoconfirm: false,
  mailer_otp_exp: 3600,
  mailer_subjects_magic_link: assunto,
  mailer_templates_magic_link_content: modelo,
  mailer_subjects_confirmation: assunto,
  mailer_templates_confirmation_content: modelo,
  ...(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
    ? { external_google_enabled: true, external_google_client_id: GOOGLE_CLIENT_ID, external_google_secret: GOOGLE_CLIENT_SECRET }
    : {}),
};

if (ver) {
  const mostrar = { ...corpo, mailer_templates_magic_link_content: `(${modelo.length} caracteres)`, mailer_templates_confirmation_content: `(${modelo.length} caracteres)` };
  if (mostrar.external_google_secret) mostrar.external_google_secret = "(oculto)";
  console.log(JSON.stringify(mostrar, null, 2));
  process.exit(0);
}

const resp = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
  method: "PATCH",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify(corpo),
});
if (!resp.ok) {
  console.error(`Falhou (${resp.status}): ${await resp.text()}`);
  process.exit(1);
}
const atual = await resp.json();
console.log("Auth configurado:");
console.log(`  site_url        ${atual.site_url}`);
console.log(`  redirects       ${atual.uri_allow_list}`);
console.log(`  modelo de e-mail aponta para /auth/confirmar: ${String(atual.mailer_templates_magic_link_content).includes("/auth/confirmar")}`);
console.log(`  Google          ${atual.external_google_enabled ? "ligado" : "desligado"}`);
