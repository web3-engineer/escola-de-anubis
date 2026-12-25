import { ListaMensagens } from "@/components/mensagens/ListaMensagens";
import { minhasConversas } from "@/lib/mensagens/consultas";
import { exigirMembro } from "@/lib/sessao";

/** No celular e no tablet em pé, uma tela de cada vez; na tela larga, a lista à esquerda e a conversa à direita. */
export default async function LayoutMensagens({ children }: LayoutProps<"/mensagens">) {
  const conversas = await minhasConversas(await exigirMembro());
  return (
    <div className={conversas.length > 0 ? "tela-larga mensagens" : undefined}>
      <ListaMensagens conversas={conversas} />
      {children}
    </div>
  );
}
