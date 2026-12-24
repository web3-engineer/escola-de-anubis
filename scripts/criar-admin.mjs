// Cria (ou atualiza) a credencial de admin da Escola: codinome + senha, sem convite. Rodar uma vez por admin.
//
// Uso:
//   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/criar-admin.mjs <codinome>
// A senha é pedida no terminal e não aparece. Se o codinome já existe, troca a senha e garante o papel de admin.
// Mesmo formato de lib/rito/credencial.ts.
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";

const FORMATO_CODINOME = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const emailInterno = (c) => `${c}@membros.anubis.invalid`;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
const codinome = (process.argv[2] ?? "").trim().toLowerCase();

if (!url || !chave) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}
if (!FORMATO_CODINOME.test(codinome)) {
  console.error("Uso: node scripts/criar-admin.mjs <codinome>  (3 a 24: letras sem acento, números, ponto, traço, sublinhado)");
  process.exit(1);
}

// Um leitor só para as duas perguntas; o que a pessoa digita não é ecoado (só o texto da pergunta aparece).
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
rl._writeToOutput = () => {};
const linhas = rl[Symbol.asyncIterator]();
const perguntarOculto = async (texto) => {
  process.stdout.write(texto);
  const { value } = await linhas.next();
  process.stdout.write("\n");
  return value ?? "";
};

const senha = await perguntarOculto(`Senha para ${codinome}: `);
const repetida = await perguntarOculto("Repita a senha: ");
rl.close();
if (senha.length < 8 || senha.length > 72) {
  console.error("A senha precisa ter de 8 a 72 caracteres.");
  process.exit(1);
}
if (senha !== repetida) {
  console.error("As duas senhas não conferem.");
  process.exit(1);
}

const admin = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

let id;
const criado = await admin.auth.admin.createUser({ email: emailInterno(codinome), password: senha, email_confirm: true });
if (criado.data?.user) {
  id = criado.data.user.id;
  console.log(`Credencial criada: ${codinome}`);
} else {
  const { data: perfil } = await admin.from("profiles").select("id").eq("codinome", codinome).maybeSingle();
  if (!perfil) {
    console.error(`Não consegui criar nem achar ${codinome}: ${criado.error?.message ?? "erro desconhecido"}`);
    process.exit(1);
  }
  id = perfil.id;
  const { error } = await admin.auth.admin.updateUserById(id, { password: senha });
  if (error) {
    console.error(`Achei ${codinome}, mas não consegui trocar a senha: ${error.message}`);
    process.exit(1);
  }
  console.log(`Credencial já existia: senha trocada para ${codinome}`);
}

const { data: atual } = await admin.from("profiles").select("rito_etapa").eq("id", id).single();
const { error } = await admin
  .from("profiles")
  .update({ papel: "admin", ...(atual?.rito_etapa === "convite" ? { rito_etapa: "nascimento", maior_18_em: new Date().toISOString() } : {}) })
  .eq("id", id);
if (error) {
  console.error(`A credencial existe, mas não consegui torná-la admin: ${error.message}`);
  process.exit(1);
}
console.log("Pronto: é admin. Entre no site com o codinome e a senha e faça o rito (o céu do seu nascimento).");
