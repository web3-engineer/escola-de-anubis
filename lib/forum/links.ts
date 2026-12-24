/** Os links do perfil: cada um vira um ícone que abre fora da Escola. O banco guarda só { url, texto? }. */
export type LinkPerfil = { url: string; texto?: string };
export type Rede = "whatsapp" | "youtube" | "tiktok" | "instagram" | "facebook" | "telegram" | "spotify" | "link";
export const MAX_LINKS = 8;
export const MAX_TEXTO_LINK = 40;

export const REDES: Record<Rede, { nome: string; dica: string }> = {
  whatsapp: { nome: "WhatsApp", dica: "Número com DDD: 85 99999-0000" },
  youtube: { nome: "YouTube", dica: "@seucanal ou o endereço do canal" },
  tiktok: { nome: "TikTok", dica: "@seunome" },
  instagram: { nome: "Instagram", dica: "@seunome" },
  facebook: { nome: "Facebook", dica: "Endereço da página" },
  telegram: { nome: "Telegram", dica: "@seunome" },
  spotify: { nome: "Spotify", dica: "Endereço do perfil ou do programa" },
  link: { nome: "Outro link", dica: "www.seusite.com.br" },
};
export type RedeEditavel = Rede;

const DONOS: [Rede, string[]][] = [
  ["whatsapp", ["wa.me", "whatsapp.com"]],
  ["youtube", ["youtube.com", "youtu.be"]],
  ["tiktok", ["tiktok.com"]],
  ["instagram", ["instagram.com"]],
  ["facebook", ["facebook.com", "fb.com", "fb.me"]],
  ["telegram", ["t.me", "telegram.me"]],
  ["spotify", ["spotify.com"]],
];
const lerUrl = (t: string): URL | null => { try { return new URL(t); } catch { return null; } };

/** A rede sai do endereço, nunca do que a pessoa disse: um ícone do YouTube leva ao YouTube. */
export function redeDe(url: string): RedeEditavel {
  const casa = lerUrl(url)?.hostname.toLowerCase() ?? "";
  return (DONOS.find(([, d]) => d.some((x) => casa === x || casa.endsWith(`.${x}`)))?.[0] ?? "link") as RedeEditavel;
}

/** "85 99999-0000", "+351 912 345 678" → só os números, com o 55 quando a pessoa escreveu só o DDD. */
function numeroWhats(t: string): string | null {
  const n = t.replace(/\D/g, "").replace(/^0+/, "");
  if (t.trim().startsWith("+")) return n.length >= 8 && n.length <= 15 ? n : null;
  if (n.length === 10 || n.length === 11) return `55${n}`;
  return n.length >= 12 && n.length <= 15 ? n : null;
}

/** O que a pessoa escreveu (número, @nome ou endereço) → endereço completo, ou a frase do que falta. */
export function montarUrl(rede: RedeEditavel, escrito: string): { url: string } | { erro: string } {
  const t = escrito.trim();
  if (!t) return { erro: "Escreva o link." };
  const pareceUrl = /^https?:\/\//i.test(t) || /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(t);
  if (rede === "whatsapp" && !/[a-z]/i.test(t)) {
    const n = numeroWhats(t);
    return n ? { url: `https://wa.me/${n}` } : { erro: "Escreva o WhatsApp com o DDD, como 85 99999-0000." };
  }
  const nome = t.replace(/^@/, "");
  if (["youtube", "tiktok", "instagram", "telegram"].includes(rede) && /^[\w.-]{2,60}$/.test(nome) && (t.startsWith("@") || !/^(www\.|[\w-]+\.(com|be|me)$)/i.test(t))) {
    return { url: { youtube: `https://www.youtube.com/@${nome}`, tiktok: `https://www.tiktok.com/@${nome}`, instagram: `https://www.instagram.com/${nome}`, telegram: `https://t.me/${nome}` }[rede as "youtube"] };
  }
  const u = pareceUrl ? lerUrl(/^https?:\/\//i.test(t) ? t : `https://${t}`) : null;
  if (!u || !u.hostname.includes(".") || u.username || u.password || /\s/.test(t)) return { erro: rede === "link" ? "Este endereço não parece completo. Exemplo: www.seusite.com.br" : `Confira o link do ${REDES[rede].nome}.` };
  if (rede !== "link" && redeDe(u.href) !== rede) return { erro: `Este endereço não é do ${REDES[rede].nome}. Para outros sites, use "Outro link".` };
  if (u.href.length > 400) return { erro: "Este endereço é longo demais." };
  return { url: u.href };
}

/** O nome que aparece embaixo do ícone quando a pessoa não escreveu um: o @ dela, ou o site. */
export function legendaDe(l: LinkPerfil): string {
  if (l.texto) return l.texto;
  const u = lerUrl(l.url), rede = redeDe(l.url);
  if (!u) return "";
  let parte = u.pathname.split("/").filter(Boolean)[0] ?? "";
  try { parte = decodeURIComponent(parte); } catch { /* fica como veio */ }
  if (rede === "whatsapp") return "Conversar";
  if (["youtube", "tiktok"].includes(rede)) return parte.startsWith("@") ? parte : "";
  if (["instagram", "telegram"].includes(rede)) return parte ? `@${parte}` : "";
  return rede === "link" ? u.hostname.replace(/^www\./, "") : "";
}

/** Como o link volta para o campo de edição. */
export function escritoDe(l: LinkPerfil): string {
  const rede = redeDe(l.url), u = lerUrl(l.url);
  if (rede === "whatsapp" && u?.hostname === "wa.me" && /^\/\d+$/.test(u.pathname)) {
    const n = u.pathname.slice(1);
    return n.startsWith("55") && (n.length === 12 || n.length === 13) ? `${n.slice(2, 4)} ${n.slice(4, -4)}-${n.slice(-4)}` : `+${n}`;
  }
  const leg = legendaDe({ url: l.url });
  return leg.startsWith("@") && "url" in montarUrl(rede, leg) && (montarUrl(rede, leg) as { url: string }).url === l.url ? leg : l.url;
}

/** Confere de novo no servidor o que a tela mandou. */
export function lerLinks(bruto: unknown): { links: LinkPerfil[] } | { erro: string } {
  if (!Array.isArray(bruto)) return { erro: "Confira os links." };
  if (bruto.length > MAX_LINKS) return { erro: `Cabem até ${MAX_LINKS} links.` };
  const links: LinkPerfil[] = [];
  for (const l of bruto as { rede?: unknown; escrito?: unknown; texto?: unknown }[]) {
    const rede = String(l?.rede) as RedeEditavel;
    if (!Object.hasOwn(REDES, rede)) return { erro: "Confira os links." };
    const r = montarUrl(rede, String(l.escrito ?? ""));
    if ("erro" in r) return r;
    const texto = String(l.texto ?? "").trim().replace(/\s+/g, " ").slice(0, MAX_TEXTO_LINK);
    if (!links.some((x) => x.url === r.url)) links.push(texto ? { url: r.url, texto } : { url: r.url });
  }
  return { links };
}
