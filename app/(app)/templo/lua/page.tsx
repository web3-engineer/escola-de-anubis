import { MoonPhase } from "astronomy-engine";
import Link from "next/link";
import { OutrosPortais } from "@/components/templo/Estande";
import { LuasDoCiclo } from "@/components/templo/LuasDoCiclo";
import { exigirMembro } from "@/lib/sessao";
import { cicloDaLua } from "@/lib/templo/ciclo";
import { dataEmSaoPaulo, PALAVRAS_FASE, TEXTO_FASE } from "@/lib/templo/dia";

export const metadata = { title: "Fases da Lua" };

const com = (f: keyof typeof TEXTO_FASE) => ({ ...TEXTO_FASE[f], palavras: PALAVRAS_FASE[f] });

export default async function FasesDaLua() {
  await exigirMembro();
  const agora = new Date();
  return (
    <div className="space-y-12">
      <LuasDoCiclo ciclo={cicloDaLua(agora)} textos={{ nova: com("nova"), crescente: com("crescente"), cheia: com("cheia"), minguante: com("minguante") }} />
      <OutrosPortais aqui="/templo/lua" angulo={MoonPhase(agora)} dia={dataEmSaoPaulo(agora).dia} />
      <p className="text-center"><Link href="/templo" className="text-ouro underline-offset-4 hover:underline">Voltar ao Templo</Link></p>
    </div>
  );
}
