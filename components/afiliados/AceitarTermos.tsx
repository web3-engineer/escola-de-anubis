import { aceitarTermos } from "@/lib/afiliados/acoes";
import { Botao } from "@/components/ui/Botao";

/** Para quem aceitou uma versão antiga: aceitar a atual libera de novo a geração de links. */
export function AceitarTermos() {
  return (
    <form action={aceitarTermos} className="vidro space-y-3 px-5 py-4 text-center">
      <p className="font-leitura text-[1.05rem] text-pergaminho/90">Os Termos mudaram desde o seu aceite. Para voltar a gerar links, aceite a versão atual.</p>
      <Botao type="submit">Li e aceito a versão atual</Botao>
    </form>
  );
}
