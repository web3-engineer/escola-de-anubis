/** As vozes que leem na Escola. Todas rodam no nosso servidor (ver voz/servidor.py). Sem dependências: a tela também usa. */
export const VOZES = [
  { id: "anubis", nome: "Anúbis", tom: "grave e serena" },
  { id: "toth", nome: "Toth", tom: "clara e firme" },
  { id: "isis", nome: "Ísis", tom: "doce e clara" },
  { id: "isis5d", nome: "Isis quinta dimensão", tom: "suave" },
  { id: "osiris", nome: "Osíris", tom: "profunda, sem pressa" },
  { id: "maat", nome: "Maat", tom: "suave e exata" },
] as const;
export type VozId = (typeof VOZES)[number]["id"];
export const VOZ_PADRAO: VozId = "anubis";
export const ehVoz = (v: unknown): v is VozId => VOZES.some((x) => x.id === v);

/** Quatro das vozes só falam português: um livro em outra língua vai para a voz que fala todas, no mesmo timbre. */
const POLIGLOTA: Record<VozId, VozId> = { anubis: "osiris", toth: "osiris", osiris: "osiris", isis: "maat", isis5d: "maat", maat: "maat" };
export const vozPara = (voz: VozId, idioma: string): VozId => (idioma === "pt" ? voz : POLIGLOTA[voz]);
