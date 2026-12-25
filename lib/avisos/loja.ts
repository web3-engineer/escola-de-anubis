import { DateTime } from "luxon";
import { emSilencio } from "./decidir.ts";

export type PreferenciaLoja = { userId: string; fuso: string; inicio: string; fim: string; ativo: boolean; ultimoAviso: string | null; pushHoje: boolean };
export type Recomendacao = { tipo: "loja"; titulo: string; corpo: string; href: string; dia: string };

function hash(s: string) { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }

/** Uma sugestão por semana, entre 15h e 18h locais. Não expõe informações pessoais no push. */
export function recomendarProduto(agora: Date, p: PreferenciaLoja, publicados: { id: string; nome: string }[]): Recomendacao | null {
  if (!p.ativo || p.pushHoje) return null;
  const local = DateTime.fromJSDate(agora).setZone(p.fuso);
  if (!local.isValid || local.hour < 15 || local.hour >= 18 || emSilencio(local.toFormat("HH:mm"), p.inicio, p.fim)) return null;
  if (local.weekday !== 1 + (hash(p.userId) % 7)) return null;
  if (p.ultimoAviso && agora.getTime() - Date.parse(p.ultimoAviso) < 6 * 24 * 60 * 60 * 1000) return null;
  // A ordem da sugestão não pode depender da ordem da vitrine, que o admin muda.
  const produtos = [...publicados].sort((a, b) => a.id.localeCompare(b.id));
  if (!produtos.length) return null;
  const semana = `${local.weekYear}-${local.weekNumber}`;
  const produto = produtos[hash(`${p.userId}:${semana}`) % produtos.length]!;
  const mensagens = [
    `Um objeto para acompanhar sua jornada: conheça ${produto.nome}.`,
    `Entre símbolos e descobertas, ${produto.nome} espera em Recomendações.`,
    `Uma descoberta para o seu caminho: veja ${produto.nome}.`,
  ];
  return { tipo: "loja", titulo: "Uma descoberta no Templo ✧", corpo: mensagens[hash(`${semana}:${p.userId}:texto`) % mensagens.length]!, href: `/recomendacoes?produto=${encodeURIComponent(produto.id)}`, dia: local.toISODate()! };
}
