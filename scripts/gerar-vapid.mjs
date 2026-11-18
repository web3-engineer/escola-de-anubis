// Gera o par de chaves VAPID do Web Push (lembretes do ritual). Rodar uma vez por ambiente.
//
// Uso:
//   node scripts/gerar-vapid.mjs
// Copie as duas linhas para o .env.local (local) ou para as variáveis da Vercel (produção).
// A chave privada é segredo: nunca no repositório e nunca com NEXT_PUBLIC_.
import { generateVAPIDKeys } from "web-push";

const { publicKey, privateKey } = generateVAPIDKeys();
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
console.log("VAPID_SUBJECT=mailto:voce@exemplo.com   # um contato seu; o serviço de push pode usá-lo se precisar avisar de abuso");
