"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EscolherLivros } from "@/components/admin/EscolherLivros";
import { salvarEstudo } from "@/lib/estudos/acoes";
import type { Modulo } from "@/lib/estudos/consultas";
import { LUGARES, MAX_ETAPAS, NOME_TIPO, tituloDaLeitura, type Acervo, type Etapa, type TipoEtapa } from "@/lib/estudos/etapas";

const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";
const mini = "rounded border border-bronze/40 px-2.5 py-1 text-sm text-cinza hover:border-ouro/60 hover:text-ouro disabled:opacity-35";
const novaEtapa = (tipo: TipoEtapa, alvo = ""): Etapa => ({ id: `e-${crypto.randomUUID().slice(0, 8)}`, tipo, alvo, texto: "" });
const VAZIO = { titulo: "", descricao: "", conteudo: "", tipo: "leitura" as Modulo["tipo"], youtube: "", ordem: 0, publicado: false, avisar: true, etapas: [] as Etapa[] };

/** O admin monta um estudo: os livros para ler (às vezes é só isso), apresentação, etapas (ler um livro da Biblioteca, escrever no caderno…) e, ao publicar, o aviso a todos. */
export function EditorEstudo({ estudo, acervo }: { estudo?: Modulo; acervo: Acervo }) {
  const router = useRouter();
  const [d, setD] = useState(() =>
    estudo
      ? { titulo: estudo.titulo, descricao: estudo.descricao, conteudo: estudo.conteudo, tipo: estudo.tipo, youtube: estudo.youtube_id ? `https://www.youtube.com/watch?v=${estudo.youtube_id}` : "", ordem: estudo.ordem, publicado: estudo.publicado, avisar: !estudo.avisado_em, etapas: estudo.etapas }
      : VAZIO,
  );
  const [recado, setRecado] = useState<{ texto: string; erro?: boolean }>();
  const [pendente, iniciar] = useTransition();
  const jaAvisado = Boolean(estudo?.avisado_em);
  const sugestao = tituloDaLeitura(d.etapas, acervo);
  const titulo = d.titulo.trim() || sugestao;
  const vaiAvisar = d.publicado && d.avisar && !jaAvisado;
  const mudar = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));
  const mudarEtapa = (id: string, p: Partial<Etapa>) => setD((x) => ({ ...x, etapas: x.etapas.map((e) => (e.id === id ? { ...e, ...p } : e)) }));
  /** Tirar e pôr de volta um livro já salvo devolve a mesma etapa, para ninguém perder a marca de leitura. */
  const tocarLivro = (slug: string) =>
    setD((x) => {
      const doLivro = (e: Etapa) => e.tipo === "livro" && e.alvo === slug;
      if (x.etapas.some(doLivro)) return { ...x, etapas: x.etapas.filter((e) => !doLivro(e)) };
      const salvas = estudo?.etapas.filter(doLivro) ?? [];
      return { ...x, etapas: [...x.etapas, ...(salvas.length ? salvas : [novaEtapa("livro", slug)])] };
    });
  const mover = (i: number, passo: number) =>
    setD((x) => {
      const etapas = [...x.etapas];
      [etapas[i], etapas[i + passo]] = [etapas[i + passo]!, etapas[i]!];
      return { ...x, etapas };
    });

  function salvar(ev: React.FormEvent) {
    ev.preventDefault();
    if (vaiAvisar && !window.confirm("Publicar e avisar todos os alunos agora? O aviso deste estudo sai uma vez só.")) return;
    setRecado(undefined);
    iniciar(async () => {
      const r = await salvarEstudo({ ...d, titulo, id: estudo?.id ?? "", ordem: Number(d.ordem), avisar: vaiAvisar }).catch(() => ({ ok: false as const, erro: "A conexão caiu. Atualize a página para ver se o estudo foi salvo." }));
      if (!r.ok) return setRecado({ texto: r.erro, erro: true });
      setRecado({ texto: r.avisados > 0 ? `Publicado. ${r.avisados} ${r.avisados === 1 ? "aluno recebeu" : "alunos receberam"} o aviso.` : d.publicado ? "Estudo salvo e publicado." : "Rascunho salvo. Só administradores o veem." });
      if (!estudo) setD(VAZIO);
      router.refresh();
    });
  }

  return (
    <form onSubmit={salvar} className="space-y-4">
      <fieldset className="rounded-xl border border-bronze/30 p-4">
        <legend className="px-1 font-titulo text-ouro">Livros para ler</legend>
        <p className="mb-4 text-sm text-cinza">Toque no livro para pôr no estudo. Se for só para ler, basta escolher e publicar. Falta algum? <Link href="/admin/livros" className="text-ouro underline underline-offset-4">Ponha o livro na Biblioteca</Link> e ele aparece aqui.</p>
        <EscolherLivros livros={acervo.obras} escolhidos={d.etapas.filter((e) => e.tipo === "livro").map((e) => e.alvo)} cheio={d.etapas.length >= MAX_ETAPAS} aoTocar={tocarLivro} />
      </fieldset>
      <label className="block text-sm text-ouro">Título<input className={campo} value={d.titulo} onChange={(e) => mudar({ titulo: e.target.value })} required={!sugestao} placeholder={sugestao} maxLength={120} />{sugestao && !d.titulo.trim() && <span className="text-xs text-cinza">Em branco, o estudo se chama “{sugestao}”.</span>}</label>
      <label className="block text-sm text-ouro">Apresentação<textarea className={campo} rows={2} value={d.descricao} onChange={(e) => mudar({ descricao: e.target.value })} maxLength={400} /><span className="text-xs text-cinza">Uma ou duas frases: por que este estudo, e por que agora.</span></label>

      <fieldset className="space-y-3 rounded-xl border border-bronze/30 p-4">
        <legend className="px-1 font-titulo text-ouro">O que o aluno vai fazer</legend>
        {d.etapas.length === 0 && <p className="text-sm text-cinza">Adicione os passos do estudo. Cada um vira uma tarefa que o aluno marca quando cumpre.</p>}
        <ol className="space-y-3">
          {d.etapas.map((e, i) => (
            <li key={e.id} className="space-y-2 rounded-lg border border-bronze/25 bg-noite/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-ouro">{i + 1}. {NOME_TIPO[e.tipo]}</span>
                <span className="flex gap-1.5">
                  <button type="button" className={mini} disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir a etapa ${i + 1}`}>↑</button>
                  <button type="button" className={mini} disabled={i === d.etapas.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer a etapa ${i + 1}`}>↓</button>
                  <button type="button" className={mini} onClick={() => mudar({ etapas: d.etapas.filter((x) => x.id !== e.id) })} aria-label={`Remover a etapa ${i + 1}`}>Remover</button>
                </span>
              </div>
              {(e.tipo === "livro" || e.tipo === "verbete" || e.tipo === "acao") && (
                <select className={campo} value={e.alvo} required onChange={(x) => mudarEtapa(e.id, { alvo: x.target.value })} aria-label={e.tipo === "livro" ? "Livro" : e.tipo === "verbete" ? "Verbete" : "Lugar da Escola"}>
                  <option value="">{e.tipo === "livro" ? "Escolha o livro" : e.tipo === "verbete" ? "Escolha o verbete" : "Escolha o lugar"}</option>
                  {e.tipo === "acao"
                    ? LUGARES.map((l) => <option key={l.href} value={l.href}>{l.nome}</option>)
                    : (e.tipo === "livro" ? acervo.obras : acervo.verbetes).map((o) => <option key={o.slug} value={o.slug}>{o.titulo}</option>)}
                </select>
              )}
              <input
                className={campo}
                value={e.texto}
                maxLength={300}
                required={e.tipo === "livre" || e.tipo === "caderno"}
                onChange={(x) => mudarEtapa(e.id, { texto: x.target.value })}
                aria-label={`Orientação da etapa ${i + 1}`}
                placeholder={e.tipo === "caderno" ? "O que escrever no caderno" : e.tipo === "livre" ? "O que fazer" : "Orientação (se quiser): até que capítulo, no que reparar…"}
              />
            </li>
          ))}
        </ol>
        {d.etapas.length < MAX_ETAPAS && (
          <div className="flex flex-wrap gap-2">
            {(Object.keys(NOME_TIPO) as TipoEtapa[]).map((t) => (
              <button key={t} type="button" className="rounded-full border border-ouro/40 px-3.5 py-1.5 text-sm text-ouro hover:bg-ouro/10" onClick={() => mudar({ etapas: [...d.etapas, novaEtapa(t)] })}>+ {NOME_TIPO[t]}</button>
            ))}
          </div>
        )}
      </fieldset>

      <details className="rounded-xl border border-bronze/30 p-4" open={Boolean(estudo?.conteudo || estudo?.youtube_id)}>
        <summary className="cursor-pointer font-titulo text-ouro">Texto, vídeo e ordem</summary>
        <div className="mt-4 space-y-4">
          <label className="block text-sm text-ouro">Texto do estudo<textarea className={campo} value={d.conteudo} onChange={(e) => mudar({ conteudo: e.target.value })} rows={8} maxLength={30000} /><span className="text-xs text-cinza">Aceita formatação Markdown.</span></label>
          <label className="block text-sm text-ouro">Link do YouTube<input className={campo} type="url" value={d.youtube} onChange={(e) => mudar({ youtube: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" /></label>
          <label className="block text-sm text-ouro">Tipo<select className={campo} value={d.tipo} onChange={(e) => mudar({ tipo: e.target.value as Modulo["tipo"] })}><option value="leitura">Leitura</option><option value="curso">Curso</option><option value="video">Vídeo</option><option value="transmissao">Transmissão ao vivo</option></select></label>
          <label className="block text-sm text-ouro">Ordem<input className={campo} type="number" value={d.ordem} onChange={(e) => mudar({ ordem: Number(e.target.value) })} min={-10000} max={10000} /><span className="text-xs text-cinza">O menor número aparece primeiro.</span></label>
        </div>
      </details>

      <div className="space-y-2">
        <label className="flex items-center gap-2.5 text-pergaminho"><input type="checkbox" checked={d.publicado} onChange={(e) => mudar({ publicado: e.target.checked })} /> Publicar no caminho de todos</label>
        {jaAvisado ? (
          <p className="text-sm text-cinza">{estudo!.avisados} {estudo!.avisados === 1 ? "aluno já recebeu" : "alunos já receberam"} o aviso deste estudo.</p>
        ) : (
          <label className={`flex items-center gap-2.5 ${d.publicado ? "text-pergaminho" : "text-cinza/60"}`}><input type="checkbox" checked={d.publicado && d.avisar} disabled={!d.publicado} onChange={(e) => mudar({ avisar: e.target.checked })} /> Mandar uma notificação para todos os alunos</label>
        )}
        {vaiAvisar && titulo && <p className="text-sm text-cinza">O aviso vai dizer: <span className="text-pergaminho">Novo estudo no seu caminho. {titulo}</span></p>}
      </div>
      <button type="submit" disabled={pendente} className="rounded-lg border border-ouro/60 px-5 py-3 font-titulo text-ouro hover:bg-ouro/10 disabled:opacity-50">{pendente ? "Salvando…" : vaiAvisar ? "Publicar e avisar todos" : d.publicado ? "Salvar e publicar" : "Salvar rascunho"}</button>
      {recado && <p role={recado.erro ? "alert" : "status"} className={recado.erro ? "text-[#e9a297]" : "text-ouro"}>{recado.texto}</p>}
    </form>
  );
}
