"use client";

import { useState } from "react";
import { IconeFechar } from "@/components/live/Icones";
import { escritoDe, MAX_LINKS, MAX_TEXTO_LINK, montarUrl, redeDe, REDES, type LinkPerfil, type Rede } from "@/lib/forum/links";
import { IconeRede } from "./IconeRede";

type Linha = { chave: number; rede: Rede; escrito: string; texto: string; tocado: boolean };
const CAMPO = "w-full border-0 border-b border-bronze/60 bg-transparent px-0 py-2 text-pergaminho placeholder:text-cinza focus:border-ouro focus:ring-0 focus:outline-none";

/** WhatsApp, YouTube, TikTok ou qualquer endereço. Vai no formulário como JSON; o servidor confere de novo. */
export function EditarLinks({ iniciais }: { iniciais: LinkPerfil[] }) {
  const [linhas, setLinhas] = useState<Linha[]>(() => iniciais.map((l, i) => ({ chave: i, rede: redeDe(l.url), escrito: escritoDe(l), texto: l.texto ?? "", tocado: false })));
  const [proxima, setProxima] = useState(iniciais.length);
  const mudar = (chave: number, m: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...m } : x)));
  const subir = (i: number) => setLinhas((l) => { const n = [...l]; [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; return n; });
  const cheio = linhas.length >= MAX_LINKS;
  return (
    <fieldset>
      <legend className="mb-1.5 font-leitura text-lg text-pergaminho/95">Seus links</legend>
      <p className="mb-4 text-sm text-cinza">Viram ícones no seu perfil. Quem tocar vai direto para lá.</p>
      <input type="hidden" name="links" value={JSON.stringify(linhas.filter((l) => l.escrito.trim()).map(({ rede, escrito, texto }) => ({ rede, escrito, texto })))} />
      {linhas.length > 0 && (
        <ol className="mb-5 space-y-5">
          {linhas.map((l, i) => {
            const r = l.escrito.trim() ? montarUrl(l.rede, l.escrito) : null;
            const erro = l.tocado && r && "erro" in r ? r.erro : null;
            const nome = REDES[l.rede].nome;
            return (
              <li key={l.chave} className="flex gap-3">
                <span className="links-aro mt-1 h-11! w-11!"><IconeRede rede={l.rede} tamanho={21} /></span>
                <div className="min-w-0 flex-1">
                  <input value={l.escrito} onChange={(e) => mudar(l.chave, { escrito: e.target.value })} onBlur={() => mudar(l.chave, { tocado: true })} placeholder={REDES[l.rede].dica} aria-label={`${nome}: endereço`} aria-invalid={!!erro} inputMode={l.rede === "whatsapp" ? "tel" : "url"} autoCapitalize="none" autoCorrect="off" maxLength={400} className={`${CAMPO} text-lg`} />
                  <input value={l.texto} onChange={(e) => mudar(l.chave, { texto: e.target.value })} placeholder={l.rede === "whatsapp" ? "O que escrever embaixo: Agendar consulta" : "O que escrever embaixo (opcional)"} aria-label={`${nome}: texto do ícone`} maxLength={MAX_TEXTO_LINK} className={CAMPO} />
                  {erro && <p role="alert" className="mt-1.5 text-sm text-[#e9a297]">{erro}</p>}
                </div>
                <div className="flex flex-col">
                  <button type="button" onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))} aria-label={`Tirar ${nome}`} className="grid h-11 w-9 place-items-center text-cinza hover:text-brasa [&_svg]:h-5 [&_svg]:w-5"><IconeFechar /></button>
                  {i > 0 && <button type="button" onClick={() => subir(i)} aria-label={`Pôr ${nome} antes`} className="grid h-11 w-9 place-items-center text-cinza hover:text-ouro"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="m6 14.5 6-6 6 6" /></svg></button>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {cheio ? <p className="text-sm text-cinza">Você chegou a {MAX_LINKS} links, o máximo.</p> : (
        <div className="flex flex-wrap gap-2">
          {(Object.keys(REDES) as Rede[]).map((r) => <button key={r} type="button" className="ficha gap-2" onClick={() => { setLinhas((l) => [...l, { chave: proxima, rede: r, escrito: "", texto: "", tocado: false }]); setProxima(proxima + 1); }}><IconeRede rede={r} tamanho={18} />{REDES[r].nome}</button>)}
        </div>
      )}
    </fieldset>
  );
}
