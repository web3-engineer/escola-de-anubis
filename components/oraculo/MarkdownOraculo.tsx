"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { ehInterno } from "@/lib/oraculo/links";
import remarkGfm from "remark-gfm";

/** Markdown do Oráculo no cliente: [[slug]] vira link do verbete; links externos mostram o domínio e abrem fora. */
/** `links`: URLs que vieram da busca nesta conversa. Só elas viram link externo (segunda barreira, além do servidor). */
export function MarkdownOraculo({ texto, verbetes, links = [] }: { texto: string; verbetes: Record<string, string>; links?: string[] }) {
  const permitidas = new Set(links);
  const md = texto.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_, slug: string, r?: string) =>
    verbetes[slug] ? `[${r ?? verbetes[slug]}](/biblioteca/v/${slug})` : (r ?? slug),
  );
  return (
    <div className="space-y-3 font-leitura text-[1.15rem] leading-relaxed text-pergaminho/95">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href = "", children }) => {
            if (ehInterno(href)) return <Link href={href} className="text-ouro underline decoration-ouro/40 underline-offset-4">{children}</Link>;
            if (!permitidas.has(href)) return <>{children}</>;
            let dominio = "";
            try {
              dominio = new URL(href).hostname.replace(/^www\./, "");
            } catch {}
            return (
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-ouro underline decoration-ouro/40 underline-offset-4">
                {children} <span className="text-xs text-cinza">({dominio})</span>
              </a>
            );
          },
          img: ({ alt }) => <>{alt}</>,
          h2: ({ children }) => <h3 className="pt-1 font-titulo text-[1.05rem] tracking-[0.05em] text-ouro">{children}</h3>,
          h3: ({ children }) => <h4 className="font-titulo text-[1rem] text-ouro/90">{children}</h4>,
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-6 marker:text-bronze">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-6 marker:text-bronze">{children}</ol>,
          blockquote: ({ children }) => <blockquote className="border-l-2 border-ouro/50 pl-4 italic">{children}</blockquote>,
        }}
      >
        {md}
      </ReactMarkdown>
    </div>
  );
}

/** Enquanto a resposta chega, nada de link: rótulos ficam, URLs somem (a versão limpa chega no fim). */
export const semLinks = (s: string) => s.replace(/\[([^\]\n]+)\]\([^)\s]*\)?/g, "$1").replace(/https?:\/\/\S+/g, "");
