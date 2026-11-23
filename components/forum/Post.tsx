import Link from "next/link";
import { TIPOS_POST, type PostVisto } from "@/lib/forum/tipos";
import { Ressoa } from "./Ressoa";

const quando = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

const ROTULOS_CADERNO: Record<string, string> = {
  contexto: "Contexto",
  intencao: "Intenção",
  setSetting: "Set e setting",
  sentiu: "O que senti",
  deuErrado: "O que deu errado",
  integrou: "O que integrei",
  referencias: "Referências",
};

export function Avatar({ nome, url, tamanho = 36 }: { nome: string; url: string | null; tamanho?: number }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={tamanho} height={tamanho} className="shrink-0 rounded-full border border-bronze/40 object-cover" style={{ width: tamanho, height: tamanho }} />
  ) : (
    <span aria-hidden style={{ width: tamanho, height: tamanho }} className="flex shrink-0 items-center justify-center rounded-full border border-bronze/40 bg-sangue/30 font-titulo text-sm text-ouro">
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

export function Post({ p, completo = false }: { p: PostVisto; completo?: boolean }) {
  const corpo = (
    <>
      <p className={`font-leitura text-[1.15rem] leading-relaxed whitespace-pre-line wrap-anywhere text-pergaminho/95 ${completo ? "" : "line-clamp-6"}`}>{p.texto}</p>
      {completo && p.caderno && (
        <dl className="mt-4 space-y-3">
          {Object.entries(p.caderno).map(([k, v]) => (
            <div key={k}>
              <dt className="font-titulo text-[0.75rem] tracking-[0.18em] text-brasa uppercase">{ROTULOS_CADERNO[k] ?? k}</dt>
              <dd className="font-leitura text-lg whitespace-pre-line text-pergaminho/95">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
  return (
    <article className="border border-bronze/30 bg-carvao/60 p-5">
      <header className="mb-3 flex items-center gap-3">
        <Avatar nome={p.autor.nome_exibicao} url={p.autor.avatar_url} />
        <div className="min-w-0">
          <Link href={`/membro/${p.autor.id}`} className="font-titulo text-[0.98rem] text-ouro hover:underline">{p.autor.nome_exibicao}</Link>
          <p className="text-xs text-cinza">
            <span className="tracking-[0.12em] text-bronze uppercase">{TIPOS_POST[p.tipo]}</span> · {quando(p.criado_em)}
            {p.local_texto ? ` · ${p.local_texto}` : ""}
            {p.ocorrido_em ? ` · aconteceu ${quando(p.ocorrido_em)}` : ""}
          </p>
        </div>
      </header>
      {completo ? corpo : <Link href={`/forum/p/${p.id}`} className="block">{corpo}</Link>}
      {p.fotos.length > 0 && (
        <div className={`mt-4 grid gap-2 ${p.fotos.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
          {p.fotos.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <a key={src} href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt="Foto do relato" loading="lazy" className="max-h-96 w-full border border-bronze/30 object-cover" /></a>
          ))}
        </div>
      )}
      <footer className="mt-4 flex items-center gap-5">
        <Ressoa postId={p.id} ressoa={p.ressoa} euRessoei={p.euRessoei} />
        {!completo && (
          <Link href={`/forum/p/${p.id}`} className="text-sm text-cinza hover:text-pergaminho">
            {p.comentarios ? `${p.comentarios} comentário${p.comentarios > 1 ? "s" : ""}` : "Comentar"}
          </Link>
        )}
      </footer>
    </article>
  );
}
