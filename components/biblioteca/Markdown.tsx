import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { lerVerbete } from "@/lib/biblioteca/carregar";

/** `[[slug]]` vira link para o verbete (com o título dele); links internos usam o Link do Next. */
export function resolverWikilinks(md: string): string {
  return md.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_, slug: string, rotulo?: string) => {
    const v = lerVerbete(slug);
    return v ? `[${rotulo ?? v.titulo}](/biblioteca/v/${slug})` : (rotulo ?? slug);
  });
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="leitura space-y-4 font-leitura text-[1.18rem] leading-relaxed text-pergaminho/90">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href = "", children: c }) =>
            href.startsWith("/") ? (
              <Link href={href} className="text-ouro underline decoration-ouro/40 underline-offset-4 hover:decoration-ouro">{c}</Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-ouro underline decoration-ouro/40 underline-offset-4 hover:decoration-ouro">
                {c} <span className="text-xs text-cinza">({new URL(href).hostname.replace(/^www\./, "")})</span>
              </a>
            ),
          h2: ({ children: c }) => <h2 className="pt-2 font-titulo text-[1.25rem] tracking-[0.03em] text-ouro">{c}</h2>,
          h3: ({ children: c }) => <h3 className="font-titulo text-[1.08rem] text-ouro/90">{c}</h3>,
          blockquote: ({ children: c }) => <blockquote className="border-l-2 border-ouro/50 pl-4 text-pergaminho/80 italic">{c}</blockquote>,
          ul: ({ children: c }) => <ul className="list-disc space-y-1 pl-6 marker:text-bronze">{c}</ul>,
          ol: ({ children: c }) => <ol className="list-decimal space-y-1 pl-6 marker:text-bronze">{c}</ol>,
        }}
      >
        {resolverWikilinks(children)}
      </ReactMarkdown>
    </div>
  );
}
