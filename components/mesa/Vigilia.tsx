import { LuaPequena } from "@/components/templo/LuaPequena";
import type { DiaVigilia } from "@/lib/ritual/vigilia";

/**
 * A Vigília: o mês em fases da Lua. O dia em que houve ritual acende em ouro; os outros ficam apagados.
 * Não há contador de sequência nem texto de cobrança: dia sem ritual é só um dia.
 * `inicio` é o dia da semana do dia 1 (0 = domingo), para alinhar o calendário.
 */
export function Vigilia({ dias, inicio = 0 }: { dias: DiaVigilia[]; inicio?: number }) {
  const feitos = dias.filter((d) => d.feito).length;
  return (
    <figure>
      <ul role="list" aria-label={`Vigília do mês: ${feitos} ${feitos === 1 ? "ritual feito" : "rituais feitos"}`} className="grid grid-cols-7 gap-y-2 text-center">
        {Array.from({ length: inicio }, (_, i) => (
          <li key={`v${i}`} aria-hidden />
        ))}
        {dias.map((d) => (
          <li key={d.dia} aria-label={`Dia ${d.dia}${d.feito ? ", ritual feito" : ""}`} className="flex flex-col items-center gap-1">
            <LuaPequena angulo={d.fase * 360} feito={d.feito} className="vigilia-lua" />
            <span className={`text-[0.8rem] leading-none ${d.feito ? "text-ouro" : "text-cinza"}`}>{d.dia}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
