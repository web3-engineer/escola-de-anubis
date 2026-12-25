import Link from "next/link";
import type { ReactNode } from "react";
import { IconeIgreja, IconeLivro, IconeSeta, IconeTerra } from "@/components/nav/icones";

const Traco = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const Pergaminho = () => (
  <Traco>
    <path d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H5a2 2 0 0 1 0-4h1V6a2 2 0 0 1 1-2Z" />
    <path d="M6 16h9a2 2 0 0 1 0 4M17 8H7M9.5 10.5h5M9.5 13h5" />
  </Traco>
);

const Estante = () => (
  <Traco>
    <path d="M4 5h3.5v13H4zM7.5 7H11v11H7.5zM12.2 7.4l3.3-.9 3 11-3.3.9zM3 20.5h18" />
  </Traco>
);

const Camadas = () => (
  <Traco>
    <path d="m12 4 9 4.5-9 4.5-9-4.5L12 4Z" />
    <path d="m3 12.5 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
  </Traco>
);

const Filme = () => (
  <Traco>
    <rect x="3" y="5" width="18" height="14" rx="1.5" />
    <path d="M3 8.5h2M3 12h2M3 15.5h2M19 8.5h2M19 12h2M19 15.5h2" />
    <path d="m10 9.2 5 2.8-5 2.8V9.2Z" />
  </Traco>
);

/** O índice da Biblioteca, como no mockup. Cursos e Vídeos só aparecem quando existe conteúdo publicado. */
export function MenuBiblioteca({ cursos, videos }: { cursos: boolean; videos: boolean }) {
  const linhas = [
    { href: "#livros", titulo: "Livros", texto: "Obras essenciais e raras.", icone: <IconeLivro tamanho={34} /> },
    { href: "/biblioteca/meus", titulo: "Meus livros", texto: "Coloque os seus, ou escolha entre milhares livres.", icone: <Estante /> },
    { href: "#textos", titulo: "Textos", texto: "Artigos, ensaios e traduções.", icone: <Pergaminho /> },
    { href: "/igreja#dogmas", titulo: "Dogmas", texto: "O que a Igreja crê, com fórmula e oração.", icone: <IconeIgreja tamanho={34} /> },
    { href: "/ressonancia", titulo: "Terra", texto: "A música que nasce do planeta, para ler junto.", icone: <IconeTerra tamanho={34} /> },
    ...(cursos ? [{ href: "/forum/aulas#cursos", titulo: "Cursos", texto: "Aulas, ciclos e formações.", icone: <Camadas /> }] : []),
    ...(videos ? [{ href: "/forum/aulas#videos", titulo: "Vídeos", texto: "Aulas, reflexões e transmissões.", icone: <Filme /> }] : []),
  ];
  return (
    <nav aria-label="Conteúdos da Biblioteca">
      <ul className="divide-y divide-ouro/30 md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 md:border-t md:border-ouro/30 md:[&>li]:border-b md:[&>li]:border-ouro/30">
        {linhas.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group flex items-center gap-5 px-1 py-5 transition-colors hover:bg-carvao/40">
              <span className="w-10 shrink-0 text-ouro">{l.icone}</span>
              <span className="min-w-0 flex-1">
                <span data-titulo className="block font-titulo text-[1.1rem] tracking-[0.2em] text-pergaminho uppercase">{l.titulo}</span>
                <span className="block font-leitura text-[1.05rem] text-pergaminho/80 italic">{l.texto}</span>
              </span>
              <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
