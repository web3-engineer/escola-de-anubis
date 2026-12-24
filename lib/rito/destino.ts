export type EtapaRito = "convite" | "nascimento" | "perguntas" | "completo";

/** Para onde mandar a pessoa conforme a etapa do rito em que ela parou. */
export function destinoPorEtapa(etapa: EtapaRito | null | undefined): string {
  switch (etapa) {
    case "nascimento":
    case "perguntas": // etapa que não existe mais: quem parou nela confirma o nascimento, já preenchido
      return "/rito/nascimento";
    case "completo":
      return "/templo";
    default:
      return "/rito/convite";
  }
}
