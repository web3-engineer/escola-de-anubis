import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { buscarBiblioteca } from "@/lib/biblioteca/buscar";

export const FERRAMENTA_BIBLIOTECA = {
  name: "buscar_biblioteca",
  description:
    "Busca na Biblioteca da Escola (verbetes e textos-fonte em domínio público: Liber AL, Kybalion, Sefer Yetzirah). Devolve trechos com título e link interno (href) para o verbete ou versículo exato. Use antes de escrever a seção Antiga; só cite literalmente trechos devolvidos aqui.",
  input_schema: {
    type: "object",
    properties: { consulta: { type: "string", description: "Termos de busca, em português ou inglês (ex.: 'vontade', 'pesagem do coração')." } },
    required: ["consulta"],
    additionalProperties: false,
  },
  strict: true,
} satisfies Anthropic.Beta.BetaTool;

const Entrada = z.object({ consulta: z.string().min(1).max(200) });

/** Executa a ferramenta; devolve o conteúdo do tool_result e se foi erro. */
export function executarBiblioteca(input: unknown): { conteudo: string; erro: boolean } {
  const r = Entrada.safeParse(input);
  if (!r.success) return { conteudo: "Entrada inválida: envie { consulta: string }.", erro: true };
  const achados = buscarBiblioteca(r.data.consulta, 6);
  if (achados.length === 0) return { conteudo: "Nada encontrado na Biblioteca para essa consulta.", erro: false };
  return { conteudo: JSON.stringify(achados), erro: false };
}
