"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Entrada, Rotulo } from "@/components/ui/Campo";
import { EscolherEstante } from "./EscolherEstante";
import { apagarLivro, renomearLivro } from "@/lib/livros/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";

/** Acertar o nome do livro ou tirá-lo da estante. Com `estante`, é um livro da Escola, e quem cuida é o admin. */
export function CuidarDoLivro({ id, titulo, autor, estante }: { id: string; titulo: string; autor: string; estante?: string }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [pendente, iniciar] = useTransition();
  const fazer = (acao: () => Promise<{ ok: true } | { ok: false; erro: string }>, depois: () => void) => {
    setErro(undefined);
    iniciar(async () => {
      const c = await chamarServidor(acao);
      if (c.ok && c.valor.ok) depois();
      else setErro(!c.ok ? c.erro : c.valor.ok ? undefined : c.valor.erro);
    });
  };
  const acao = "py-2 text-ouro underline-offset-4 hover:underline disabled:opacity-50";
  return (
    <div className="mt-2">
      {editando ? (
        <form
          className="mt-3 max-w-md space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            fazer(() => renomearLivro({ id, titulo: String(f.get("titulo")), autor: String(f.get("autor")), ...(estante ? { estante: String(f.get("estante")) } : {}) }), () => {
              setEditando(false);
              router.refresh();
            });
          }}
        >
          <div><Rotulo htmlFor="livro-titulo">Título</Rotulo><Entrada id="livro-titulo" name="titulo" defaultValue={titulo} required maxLength={200} /></div>
          <div><Rotulo htmlFor="livro-autor">Autor</Rotulo><Entrada id="livro-autor" name="autor" defaultValue={autor} maxLength={160} /></div>
          {estante && <EscolherEstante name="estante" valor={estante} />}
          <div className="flex gap-3">
            <Botao type="submit" variante="sutil" disabled={pendente}>Guardar</Botao>
            <button type="button" onClick={() => setEditando(false)} className="px-3 text-cinza hover:text-pergaminho">Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-x-6">
          <button type="button" onClick={() => setEditando(true)} className={acao}>{estante ? "Acertar título, autor e estante" : "Acertar título e autor"}</button>
          <button
            type="button"
            disabled={pendente}
            onClick={() => window.confirm(estante ? "Tirar este livro da Biblioteca? Ele some para todos os membros e o texto é apagado. As notas de cada um ficam no caderno." : "Tirar este livro da sua estante? O texto é apagado da Escola; as suas notas ficam no caderno.") && fazer(() => apagarLivro(id), () => router.replace(estante ? "/admin/livros" : "/biblioteca/meus"))}
            className={acao}
          >
            {estante ? "Tirar da Biblioteca" : "Tirar da estante"}
          </button>
        </div>
      )}
      {erro && <p role="alert" className="mt-2 text-sm text-[#e9a297]">{erro}</p>}
    </div>
  );
}
