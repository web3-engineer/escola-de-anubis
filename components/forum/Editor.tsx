"use client";

import { useActionState, useRef, useState } from "react";
import { criarPost, type EstadoPost } from "@/lib/forum/acoes";
import { reencodarSemExif } from "@/lib/forum/imagem";
import { TIPOS_POST, type Espaco, type TipoPost } from "@/lib/forum/tipos";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Ajuda, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";

const PERGUNTAS_CADERNO: [string, string][] = [
  ["contexto", "Contexto: o que você estava estudando e por quê"],
  ["intencao", "Intenção"],
  ["setSetting", "Set e setting: estado interno e ambiente"],
  ["sentiu", "O que você observou e sentiu"],
  ["deuErrado", "O que deu errado ou te surpreendeu"],
  ["integrou", "O que você integrou depois"],
  ["referencias", "Referências (autor, obra, ano)"],
];

type Foto = { path: string; previa: string };

const LIMITE_POST = 8000;

export function Editor({ userId, espaco = "forum", tipos, inicial }: { userId: string; espaco?: Espaco; tipos: TipoPost[]; inicial?: { tipo?: string; texto?: string } }) {
  const [estado, agir, enviando] = useActionState<EstadoPost, FormData>(criarPost, {});
  const [tipo, setTipo] = useState<TipoPost>((tipos.includes(inicial?.tipo as TipoPost) ? inicial?.tipo : tipos[0]) as TipoPost);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [subindo, setSubindo] = useState(false);
  const [erroFoto, setErroFoto] = useState<string>();
  // datetime-local não tem fuso: converte no aparelho para ISO com fuso, senão o servidor (UTC) erra em 3 horas.
  const [ocorridoIso, setOcorridoIso] = useState(estado.valores?.ocorrido_em ?? "");
  const entradaFotos = useRef<HTMLInputElement>(null);
  const v = estado.valores ?? {};
  const [tamanho, setTamanho] = useState((v.texto ?? inicial?.texto ?? "").length);

  async function anexar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErroFoto(undefined);
    const vagas = 4 - fotos.length;
    if (arquivos.length > vagas) setErroFoto(`Cabem só mais ${vagas} foto${vagas === 1 ? "" : "s"}.`);
    setSubindo(true);
    const sb = criarClienteNavegador();
    const novas: Foto[] = [];
    for (const arq of [...arquivos].slice(0, vagas)) {
      try {
        const blob = await reencodarSemExif(arq);
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await sb.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        novas.push({ path, previa: URL.createObjectURL(blob) });
      } catch {
        setErroFoto("Uma das fotos não subiu. Tente outra.");
      }
    }
    setFotos((f) => [...f, ...novas]);
    setSubindo(false);
    if (entradaFotos.current) entradaFotos.current.value = "";
  }

  async function remover(path: string) {
    setFotos((f) => f.filter((x) => x.path !== path));
    await criarClienteNavegador().storage.from("fotos").remove([path]);
  }

  return (
    <Painel>
      <form action={agir} className="space-y-6">
        <input type="hidden" name="espaco" value={espaco} />
        {fotos.map((f) => <input key={f.path} type="hidden" name="fotos" value={f.path} />)}

        {tipos.length > 1 && (
          <fieldset>
            <legend className="mb-2 font-leitura text-lg text-pergaminho/95">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {tipos.map((t) => (
                <label key={t} className={`cursor-pointer border px-3 py-1.5 text-sm ${tipo === t ? "border-ouro bg-sangue/40 text-ouro" : "border-bronze/40 text-pergaminho/95"}`}>
                  <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
                  {TIPOS_POST[t]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {tipos.length === 1 && <input type="hidden" name="tipo" value={tipo} />}

        {tipo === "caderno" ? (
          PERGUNTAS_CADERNO.map(([k, rotulo]) => (
            <div key={k}>
              <Rotulo htmlFor={`c-${k}`}>{rotulo}</Rotulo>
              <AreaTexto id={`c-${k}`} name={`caderno_${k}`} maxLength={4000} defaultValue={v[`caderno_${k}`]} className="min-h-24" />
            </div>
          ))
        ) : (
          <div>
            <Rotulo htmlFor="texto">O que aconteceu</Rotulo>
            {(inicial?.texto?.length ?? 0) > LIMITE_POST && (
              <p className="mb-2 border-l-2 border-brasa/70 pl-3 text-sm text-pergaminho/95">O Fórum aceita até 8000 caracteres — corte antes de publicar.</p>
            )}
            <AreaTexto
              id="texto"
              name="texto"
              required
              maxLength={LIMITE_POST}
              defaultValue={v.texto ?? inicial?.texto}
              onChange={(e) => setTamanho(e.target.value.length)}
              placeholder="Conte do jeito que veio."
            />
            <p className={`mt-1 text-xs ${tamanho > LIMITE_POST ? "text-brasa" : "text-cinza"}`}>{tamanho}/{LIMITE_POST}</p>
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Rotulo htmlFor="ocorrido_em">Quando aconteceu (opcional)</Rotulo>
            <Entrada
              id="ocorrido_em"
              type="datetime-local"
              onChange={(e) => {
                const d = new Date(e.target.value);
                setOcorridoIso(e.target.value && !Number.isNaN(d.getTime()) ? d.toISOString() : "");
              }}
            />
            <input type="hidden" name="ocorrido_em" value={ocorridoIso} />
          </div>
          <div>
            <Rotulo htmlFor="local_texto">Onde (opcional)</Rotulo>
            <Entrada id="local_texto" name="local_texto" maxLength={120} defaultValue={v.local_texto} placeholder="Baturité, CE" />
          </div>
        </div>

        <div>
          <p className="mb-2 font-leitura text-lg text-pergaminho/95">Fotos (até 4)</p>
          {fotos.length > 0 && (
            <ul className="mb-3 flex flex-wrap gap-2">
              {fotos.map((f) => (
                <li key={f.path} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.previa} alt="" className="h-20 w-20 border border-bronze/40 object-cover" />
                  <button type="button" onClick={() => remover(f.path)} aria-label="Remover foto" className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full border border-bronze/40 bg-noite text-base text-pergaminho">×</button>
                </li>
              ))}
            </ul>
          )}
          {fotos.length < 4 && (
            <input ref={entradaFotos} type="file" accept="image/*" multiple disabled={subindo} onChange={(e) => anexar(e.target.files)} className="w-full max-w-full text-sm text-cinza file:mr-3 file:border file:border-bronze/50 file:bg-transparent file:px-3 file:py-1.5 file:text-pergaminho" />
          )}
          <Ajuda>{subindo ? "Preparando as fotos…" : "A localização (GPS) e os dados da câmera são removidos antes de subir."}</Ajuda>
          <Erro>{erroFoto}</Erro>
        </div>

        <Erro>{estado.erro}</Erro>
        <div className="text-right">
          <Botao type="submit" disabled={enviando || subindo}>{enviando ? "Publicando…" : "Publicar"}</Botao>
        </div>
      </form>
    </Painel>
  );
}
