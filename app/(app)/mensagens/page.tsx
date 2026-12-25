import { minhasConversas } from "@/lib/mensagens/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Mensagens" };

/** A lista mora na moldura (layout.tsx). Aqui fica só o lugar da conversa, que aparece na tela larga. */
export default async function Mensagens() {
  if ((await minhasConversas(await exigirMembro())).length === 0) return null;
  return (
    <div className="conversa hidden! items-center justify-center p-8 lg:flex!">
      <p className="max-w-[26ch] text-center font-leitura text-xl text-balance text-cinza">Escolha uma conversa ao lado. Só as duas pessoas leem.</p>
    </div>
  );
}
