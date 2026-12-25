"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { salvarPix } from "@/lib/loja/acoes";
import type { PixEscola } from "@/lib/loja/consultas";
import { mostrarPix, TIPOS_PIX_ESCOLA } from "@/lib/loja/pix";
import { chamarServidor } from "@/lib/ritual/chamar";

const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";

/** A chave que recebe as doações. Sem chave, o cartão não aparece. */
export function FormPix({ pix }: { pix: PixEscola | null }) {
  const router = useRouter();
  const [tipo, setTipo] = useState(pix?.tipo ?? "cnpj");
  const [chave, setChave] = useState(pix ? mostrarPix(pix.tipo, pix.chave) : "");
  const [nome, setNome] = useState(pix?.nome ?? "");
  const [recado, setRecado] = useState<{ erro?: string; certo?: string }>({});
  const [salvando, iniciar] = useTransition();
  const mandar = (c: string) => iniciar(async () => {
    const r = await chamarServidor(() => salvarPix({ tipo, chave: c, nome }));
    if (!r.ok || r.valor.erro) return setRecado({ erro: r.ok ? r.valor.erro : r.erro });
    setRecado({ certo: c ? "Chave salva. O cartão já aparece em Recomendações." : "O cartão saiu de Recomendações." });
    if (!c) { setChave(""); setNome(""); }
    router.refresh();
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); mandar(chave); }} className="space-y-4">
      <p className="font-leitura text-lg text-pergaminho/90">{pix ? "Esta é a chave que a tribo vê no alto de Recomendações." : "Sem uma chave, o cartão de doação não aparece para a tribo."} Todo membro vê a chave e o nome: prefira CNPJ, e-mail ou chave aleatória ao CPF de alguém. Quando ela muda, os outros ADMs recebem um aviso.</p>
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <label className="block text-sm text-ouro">Tipo da chave<select className={campo} value={tipo} onChange={(e) => setTipo(e.target.value)}>{TIPOS_PIX_ESCOLA.map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}</select></label>
        <label className="block text-sm text-ouro">Chave Pix<input className={campo} required maxLength={80} autoComplete="off" value={chave} onChange={(e) => setChave(e.target.value)} /></label>
      </div>
      <label className="block text-sm text-ouro">Nome de quem recebe, como aparece no banco<input className={campo} required maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} /></label>
      {recado.erro && <p role="alert" className="text-[#e9a297]">{recado.erro}</p>}
      {recado.certo && <p role="status" className="text-ouro">{recado.certo}</p>}
      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" disabled={salvando} className="rounded-lg border border-ouro/60 px-5 py-2 font-titulo text-ouro hover:bg-ouro/10 disabled:opacity-50">{salvando ? "Salvando…" : "Salvar chave"}</button>
        {pix && <button type="button" disabled={salvando} onClick={() => { if (confirm("Tirar o cartão de doação de Recomendações?")) mandar(""); }} className="py-2 text-sm text-cinza hover:text-brasa">Tirar a chave</button>}
      </div>
    </form>
  );
}
