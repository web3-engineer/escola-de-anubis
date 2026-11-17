import * as A from "astronomy-engine";
import { norm360, signoDe } from "./signos";
import type { Signo } from "./tipos";

export type FaseLua = "nova" | "crescente" | "cheia" | "minguante";

/** Fase (em quatro, centradas em 0°/90°/180°/270° de elongação), signo tropical e fração iluminada da Lua. */
export function luaDoDia(d: Date): { fase: FaseLua; signo: Signo; iluminacao: number } {
  const angulo = A.MoonPhase(d);
  const fase: FaseLua = angulo < 45 || angulo >= 315 ? "nova" : angulo < 135 ? "crescente" : angulo < 225 ? "cheia" : "minguante";
  return {
    fase,
    signo: signoDe(norm360(A.EclipticGeoMoon(d).lon)).signo,
    iluminacao: A.Illumination(A.Body.Moon, d).phase_fraction,
  };
}

export const NOME_FASE: Record<FaseLua, string> = { nova: "Lua nova", crescente: "Lua crescente", cheia: "Lua cheia", minguante: "Lua minguante" };
