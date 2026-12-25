import Link from "next/link";
import { Busca } from "@/components/biblioteca/Busca";
import { Estante } from "@/components/biblioteca/Estante";
import { FiltrosBiblioteca } from "@/components/biblioteca/FiltrosBiblioteca";
import { FocarBusca } from "@/components/biblioteca/FocarBusca";
import { MenuBiblioteca } from "@/components/biblioteca/MenuBiblioteca";
import { SeloNatureza } from "@/components/biblioteca/SeloNatureza";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { BIBLIOTECA } from "@/lib/compartilhar";
import { listarObras, listarVerbetes } from "@/lib/biblioteca/carregar";
import { acharLivrosPostos, buscarBiblioteca, listarPorFiltros } from "@/lib/biblioteca/buscar";
import { filtrosAtivos, lerFiltros } from "@/lib/biblioteca/filtros";
import { porEstante } from "@/lib/biblioteca/estantes";
import { TRADICOES } from "@/lib/biblioteca/tradicoes";
import { modulos, videosCanal } from "@/lib/estudos/consultas";
import { livrosDaEscola, meusLivros } from "@/lib/livros/obra";
import { naBiblioteca, naEstante } from "@/lib/livros/tipos";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Biblioteca" };

export default async function Biblioteca({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const filtros = lerFiltros(sp);
  const comTermo = q.trim() !== "";
  const verbetes = listarVerbetes();
  const s = await exigirMembro();
  const postos = (await livrosDaEscola(s.supabase)).map(naBiblioteca);
  const obras = [...listarObras(), ...postos];
  // Só a estante escolhida, sem termo nem outros filtros: mostra a própria estante em vez de uma lista.
  const soEstante = !comTermo && Boolean(filtros.estante) && !filtros.tipo && !filtros.natureza && !filtros.tradicao;
  const resultados = comTermo
    ? [...acharLivrosPostos(q, postos, filtros), ...buscarBiblioteca(q, 50, undefined, filtros)]
    : filtrosAtivos(filtros) && !soEstante
      ? [...listarPorFiltros(filtros), ...acharLivrosPostos("", postos, filtros)].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt"))
      : null;
  const estantes = porEstante(obras);
  const pedeTermo = !comTermo && filtros.tipo === "texto";
  const porTradicao = (t: string) => verbetes.filter((v) => v.tradicao === t).length;
  // Só tradições com verbete publicado: nada de cartão vazio.
  const tradicoes = TRADICOES.filter((t) => porTradicao(t.slug) > 0);
  // Vindo da lupa do cabeçalho: abre direto no campo de busca, sem o topo grande.
  const paraBuscar = sp.buscar === "1";
  // A página de entrada (sem busca nem filtro) tem o topo do mockup e o índice; Cursos e Vídeos só se existirem.
  const inicio = !comTermo && !filtrosAtivos(filtros) && !paraBuscar;
  const [cursos, videos, meus] = inicio
    ? await Promise.all([modulos(s.supabase).then((m) => m.some((x) => x.tipo === "curso")), videosCanal().then((v) => v.length > 0), meusLivros(s.supabase, s.user.id)])
    : [false, false, []];

  return (
    <div className="tela-larga space-y-10">
      {inicio ? (
        <>
          <TopoPagina
            titulo="Biblioteca"
            subtitulo="Estudos, livros e documentos da Tradição."
            imagem={{ src: "/arte/paginas/biblioteca.webp", alt: "Biblioteca de pedra com estantes e um livro aberto sob o ankh", largura: 680, altura: 336 }}
          />
          <Compartilhar {...BIBLIOTECA} className="-mt-4 flex flex-col items-center" />
          <MenuBiblioteca cursos={cursos} videos={videos} />
        </>
      ) : (
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Biblioteca</h1>
      )}
      <div className="scroll-mt-28 md:scroll-mt-20">
        <p className="mb-4 font-leitura text-lg text-pergaminho/95 italic">Estudo sério: cada afirmação com autor, obra e página.</p>
        <Busca q={q} filtros={filtros} />
        <FiltrosBiblioteca q={q} filtros={filtros} estantes={estantes} />
        {paraBuscar && <FocarBusca />}
      </div>

      {resultados ? (
        <section aria-live="polite">
          <h2 className="mb-4 font-titulo text-[1.1rem] text-ouro">
            {pedeTermo
              ? "Digite um termo para buscar dentro dos livros."
              : resultados.length
                ? `${resultados.length} achado${resultados.length > 1 ? "s" : ""}${comTermo ? ` para “${q}”` : ""}`
                : comTermo
                  ? `Nada encontrado para “${q}”.`
                  : "Nada com esses filtros."}
          </h2>
          <ul className="space-y-3">
            {resultados.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="block border-l-2 border-bronze/40 py-1 pl-4 hover:border-ouro">
                  <span className="flex flex-wrap gap-x-3">
                    <span className="font-titulo text-[0.72rem] tracking-[0.2em] text-brasa">{r.tipo === "verbete" ? "VERBETE" : r.tipo === "livro" ? "LIVRO" : "TRECHO DE LIVRO"}</span>
                    {r.natureza && <SeloNatureza natureza={r.natureza} simples className="text-bronze" />}
                  </span>
                  <p className="font-titulo text-[1.05rem] text-ouro">{r.titulo}</p>
                  <p className="font-leitura text-[1.05rem] text-pergaminho/95">{r.trecho}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          {!soEstante && tradicoes.length > 0 && <section id="textos" className="scroll-mt-28 md:scroll-mt-20">
            <h2 className="mb-1 font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Textos por tradição</h2>
            <p className="mb-4 font-leitura text-lg text-pergaminho/95 italic">Verbetes da Escola, com as fontes de cada afirmação.</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {tradicoes.map((t) => (
                <li key={t.slug}>
                  <Link href={`/biblioteca/${t.slug}`} className="flex h-full flex-col justify-between vidro p-4 hover:border-ouro/60">
                    <span className="font-titulo text-[1rem] text-ouro">{t.nome}</span>
                    <span className="mt-2 text-sm text-cinza">{porTradicao(t.slug)} verbete{porTradicao(t.slug) > 1 ? "s" : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>}
          <section id="livros" className="scroll-mt-28 md:scroll-mt-20">
            <h2 className="mb-1 font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Livros</h2>
            <p className="mb-5 font-leitura text-lg text-pergaminho/95 italic">Obras raras traduzidas pela Escola e livros escolhidos para você. Leia em pergaminho ou ouça.</p>
            {s.perfil.papel === "admin" && <p className="mb-6"><Link href="/admin/livros" className="inline-block border border-ouro/60 px-5 py-2.5 font-titulo text-[0.95rem] text-ouro hover:bg-ouro/10">Pôr um livro na Biblioteca</Link></p>}
            <div className="space-y-12">
              {meus.length > 0 && (
                <div>
                  <Estante nome="Meus livros" livros={meus.slice(0, 5).map(naEstante)} />
                  <Link href="/biblioteca/meus" className="mt-3 inline-block py-2 text-ouro underline-offset-4 hover:underline">{meus.length > 5 ? `Ver os ${meus.length} livros` : "Colocar outro livro"}</Link>
                </div>
              )}
              {estantes.filter((e) => !filtros.estante || e.slug === filtros.estante).map((e) => <Estante key={e.slug} nome={e.nome} livros={e.livros} />)}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
