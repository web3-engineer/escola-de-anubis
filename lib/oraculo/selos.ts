import type Anthropic from "@anthropic-ai/sdk";

type Msg = Anthropic.Beta.BetaMessageParam;
export type Selo = { rotulo: string; href: string };

/** Ferramentas de escrita e o selo que cada uma deixa na conversa (os mesmos de `ResultadoFerramenta.acao`). */
export const SELOS_DE_ESCRITA = {
  guardar_no_caderno: { rotulo: "Guardado no seu caderno", href: "/selo/caderno" },
  anotar_carta_do_dia: { rotulo: "Anotado na carta de hoje", href: "/ritual/diario" },
} as const satisfies Record<string, Selo>;

export type FerramentaDeEscrita = keyof typeof SELOS_DE_ESCRITA;
export const ehEscrita = (nome: string): nome is FerramentaDeEscrita => Object.hasOwn(SELOS_DE_ESCRITA, nome);

type Bloco = { type?: unknown; id?: unknown; name?: unknown; tool_use_id?: unknown; is_error?: unknown };
const blocosDe = (m: unknown): Bloco[] => {
  const content = (m as { content?: unknown } | null)?.content;
  return Array.isArray(content) ? (content.filter((b) => b && typeof b === "object") as Bloco[]) : [];
};

/**
 * Reconstrói os selos de um turno guardado em `oracle_messages.conteudo`: cada `tool_use` de escrita cujo
 * `tool_result` (pelo `tool_use_id`) não veio com `is_error`, na ordem das chamadas.
 */
export function selosDoTurno(turno: Msg[]): Selo[] {
  if (!Array.isArray(turno)) return [];
  const blocos = turno.flatMap(blocosDe);
  const deuCerto = new Set(blocos.filter((b) => b.type === "tool_result" && b.is_error !== true).map((b) => b.tool_use_id));
  return blocos
    .filter((b) => b.type === "tool_use" && typeof b.name === "string" && ehEscrita(b.name) && deuCerto.has(b.id))
    .map((b) => ({ ...SELOS_DE_ESCRITA[b.name as FerramentaDeEscrita] }));
}
