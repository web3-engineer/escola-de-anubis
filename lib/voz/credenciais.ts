import "server-only";

/**
 * Credenciais do Vertex (as mesmas da Zaeon). GOOGLE_CREDENTIALS pode vir como JSON de uma linha, JSON com quebras de
 * linha reais dentro da private_key (comum em .env) ou faltar, e então valem GOOGLE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY.
 * Adaptado de zaeon-os/lib/ai/vertex-credentials.ts.
 */
const semAspas = (s?: string) => (s || "").replace(/^["']|["']$/g, "");

export function credenciaisVertex(): { project: string; client_email: string; private_key: string; location: string } {
  const bruto = process.env.GOOGLE_CREDENTIALS || "";
  let c: Record<string, string> = {};
  if (bruto) {
    try {
      c = JSON.parse(bruto);
    } catch {
      try {
        c = JSON.parse(bruto.replace(/\n/g, "\\n"));
      } catch {
        c = {};
      }
    }
  }
  const project = c.project_id || semAspas(process.env.GOOGLE_PROJECT_ID);
  const client_email = c.client_email || semAspas(process.env.GOOGLE_CLIENT_EMAIL);
  let private_key = c.private_key || semAspas(process.env.GOOGLE_PRIVATE_KEY) || "";
  if (private_key.includes("\\n")) private_key = private_key.replace(/\\n/g, "\n");
  const location = semAspas(process.env.GOOGLE_LOCATION) || "us-central1";
  return { project, client_email, private_key, location };
}
