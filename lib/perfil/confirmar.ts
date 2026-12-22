/** A palavra que confirma apagar a conta (tela e servidor usam a mesma regra). */
export const confirmou = (valor: unknown) => String(valor ?? "").trim().toUpperCase() === "APAGAR";
