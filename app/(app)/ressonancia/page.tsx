import { MoonPhase } from "astronomy-engine";
import { PaginaDaTerra } from "@/components/ressonancia/PaginaDaTerra";
import { OutrosPortais } from "@/components/templo/Estande";
import { exigirMembro } from "@/lib/sessao";
import { dataEmSaoPaulo } from "@/lib/templo/dia";

export const metadata = { title: "O coração da Terra" };

export default async function Ressonancia() {
  await exigirMembro();
  const agora = new Date();
  return (
    <div className="terra-larga tela-larga space-y-14">
      <PaginaDaTerra livros="/biblioteca" />
      <OutrosPortais aqui="/ressonancia" angulo={MoonPhase(agora)} dia={dataEmSaoPaulo(agora).dia} />
    </div>
  );
}
