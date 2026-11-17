export type EtapaRito = "convite" | "nascimento" | "perguntas" | "completo";

/** Para onde mandar a pessoa conforme a etapa do rito em que ela parou. */
export function destinoPorEtapa(etapa: EtapaRito | null | undefined): string {
  switch (etapa) {
    case "nascimento":
      return "/rito/nascimento";
    case "perguntas":
      return "/rito/perguntas";
    case "completo":
      return "/templo";
    default:
      return "/rito/convite";
  }
}
