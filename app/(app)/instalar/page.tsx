import { BotaoInstalar } from "@/components/pwa/BotaoInstalar";
import { Painel } from "@/components/ui/Painel";

export const metadata = { title: "Instalar a Escola" };

export default function Instalar() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Leve a Escola com você</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Como um app: abre em tela cheia, direto da sua tela inicial, e guarda o seu Selo para ler sem internet.</p>
      </header>
      <Painel>
        <BotaoInstalar />
      </Painel>
    </div>
  );
}
