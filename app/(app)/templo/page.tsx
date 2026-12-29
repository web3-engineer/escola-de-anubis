import Link from "next/link";
import type { ComponentProps } from "react";
import { arteDaCarta } from "@/components/mesa/CartaArte";
import { CartaoRitual } from "@/components/mesa/CartaoRitual";
import { Missoes } from "@/components/templo/Missoes";
import { PalavraDaVisita } from "@/components/templo/PalavraDaVisita";
import { PassosDeHoje } from "@/components/templo/PassosDeHoje";
import { ObjetivosDoDia } from "@/components/templo/ObjetivosDoDia";
import { CartaoTemplo } from "@/components/templo/CartaoTemplo";
import { Hoje } from "@/components/templo/Hoje";
import { RetomarEstudos } from "@/components/templo/RetomarEstudos";
import { SuaPorta } from "@/components/templo/SuaPorta";
import { BotaoLink } from "@/components/ui/Botao";
import { NOME_FASE } from "@/lib/astro/luaDoDia";
import type { Mapa } from "@/lib/astro/tipos";
import { tituloCurto } from "@/lib/biblioteca/capa";
import { lerTexto, listarObras, listarVerbetes } from "@/lib/biblioteca/carregar";
import { provasMarcadas, travessias, ultimoPasso } from "@/lib/caminho/consultas";
import { caminhoCompleto, montarCaminho, normalizarCapitulo, podePesar, provasFeitas } from "@/lib/caminho/estado";
import { porta } from "@/lib/caminho/portas";
import { lerCarta } from "@/lib/conteudo/tarot";
import { capitulo } from "@/lib/desperto/capitulos";
import { cuidadosRecentes } from "@/lib/cuidados/consultas";
import { livroDoTrabalho, livroUnico } from "@/lib/estudos/trabalho";
import { acervo, doCaminho, estudosDaPessoa, estudosNovos } from "@/lib/estudos/consultas";
import { fraseDoDia, listarFrases } from "@/lib/pergaminho/frases";
import { recomendarVerbete } from "@/lib/recomendar";
import { listarTiragens, ultimaTiragem } from "@/lib/ritual/consultas";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import { contaAnubis } from "@/lib/forum/consultas";
import { TIPOS_POST, type TipoPost } from "@/lib/forum/tipos";
import { livrosDaEscola, meusLivros } from "@/lib/livros/obra";
import { corDoLivro, obraDoLivro } from "@/lib/livros/tipos";
import { exigirMembro } from "@/lib/sessao";
import { dataEmSaoPaulo, faseDoCiclo, TEXTO_FASE } from "@/lib/templo/dia";
import { palavrasDoDia } from "@/lib/templo/palavras";

export const metadata = { title: "Templo" };


function saudacao(nome: string) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()));
  if (h < 5) return `A madrugada também ensina, ${nome}.`;
  if (h < 12) return `Bom dia, ${nome}.`;
  if (h < 18) return `Boa tarde, ${nome}.`;
  return `Boa noite, ${nome}.`;
}

export default async function Templo() {
  const s = await exigirMembro();
  const agora = new Date();
  const atual = normalizarCapitulo(s.perfil.capitulo);
  const [{ data: chart }, { data: posts }, tiragem, tiragens, feitas, ts, estudos, novos, passo, cuidados, meus, daEscola, livraria] = await Promise.all([
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>(),
    contaAnubis(s).then(async (anubis) => (anubis ? await s.supabase.from("posts").select("id, tipo, texto, criado_em").eq("espaco", "forum").eq("autor", anubis).order("criado_em", { ascending: false }).limit(3) : { data: [] })),
    ultimaTiragem(s.supabase),
    listarTiragens(s.supabase, 12),
    provasMarcadas(s.supabase, s.user.id, atual),
    travessias(s.supabase, s.user.id),
    estudosDaPessoa(s.supabase),
    estudosNovos(s.supabase),
    ultimoPasso(s.supabase, s.user.id),
    cuidadosRecentes(s.supabase, agora),
    meusLivros(s.supabase, s.user.id),
    livrosDaEscola(s.supabase),
    acervo(s.supabase),
  ]);
  const completo = caminhoCompleto(atual, ts);
  const daCarta = tiragem ? lerCarta(tiragem.carta) : null;
  const carta = tiragem && daCarta ? { dia: tiragem.dia, titulo: tituloDaCarta(daCarta.titulo, tiragem.invertida), arte: arteDaCarta(daCarta), invertida: tiragem.invertida } : null;
  const fase = faseDoCiclo(agora);
  const cap = capitulo(atual);
  const obras = listarObras();
  const verbetes = listarVerbetes();
  const nomesObras: ComponentProps<typeof RetomarEstudos>["obras"] = Object.fromEntries(obras.map((o) => [o.obra, { titulo: tituloCurto(o.titulo), capitulos: lerTexto(o.obra)?.capitulos.length ?? 0, capa: o.capa ?? null, cor: o.capaCor ?? "#3a2a2a", capaTitulo: o.capaTitulo ?? false }]));
  for (const l of [...meus, ...daEscola]) nomesObras[obraDoLivro(l.id)] = { titulo: l.titulo, capitulos: l.sumario.length, capa: null, cor: corDoLivro(l.id), capaTitulo: false };
  const nomesVerbetes = Object.fromEntries(verbetes.map((v) => [v.slug, v.titulo]));
  const alquimia = s.perfil.alquimia_status === "aprovado" || s.perfil.papel === "admin";

  const provas = completo ? [] : (porta(atual)?.provas ?? []);
  const pesar = !completo && podePesar(atual, feitas);
  // Primeiro o que é novo; depois, na ordem do admin.
  const pendentes = doCaminho(estudos).filter((e) => e.proxima).sort((a, b) => Number(novos.has(b.estudo.id)) - Number(novos.has(a.estudo.id)));
  const { ano, mes, dia } = dataEmSaoPaulo(agora);
  const frases = listarFrases();
  const palavras = palavrasDoDia({
    frases,
    doDia: frases.indexOf(fraseDoDia(agora, frases)),
    praticas: TEXTO_FASE[fase].praticas,
    fase: NOME_FASE[fase],
    leitura: chart ? recomendarVerbete(chart.dados, cap.n, verbetes) : null,
  });

  return (
    <div className="tela-larga space-y-8">
      <Hoje saudacao={saudacao(s.perfil.nome_exibicao)} />

      <PassosDeHoje
        carta={carta && { dia: carta.dia, titulo: carta.titulo }}
        passo={passo}
        cuidados={cuidados}
        novidade={pendentes.some((e) => novos.has(e.estudo.id))}
        missoes={pendentes.length ? <Missoes estudos={pendentes} novos={novos} acervo={livraria} /> : null}
        livro={livroUnico(pendentes, livraria)}
        obras={[...obras.map((o) => o.obra), ...daEscola.map((l) => obraDoLivro(l.id))]}
      />

      <ObjetivosDoDia objetivos={tiragens.flatMap((t) => {
        const c = lerCarta(t.carta);
        return c ? [{ id: t.id, dia: t.dia, titulo: tituloDaCarta(c.titulo, t.invertida), pratica: c.pratica, concluida: t.pratica_concluida }] : [];
      })} />

      {/* Deitado e no computador, os cartões do dia ficam lado a lado. */}
      <div className="space-y-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <RetomarEstudos obras={nomesObras} verbetes={nomesVerbetes} trabalho={livroDoTrabalho(pendentes, novos, livraria)} />
        <div className="space-y-8 lg:space-y-6">
          <CartaoRitual ultima={carta} />
          <PalavraDaVisita dia={`${ano}-${mes}-${dia}`} palavras={palavras} />
        </div>
      </div>

      <section className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        <h2 className="mb-4 font-titulo text-[1.3rem] text-ouro lg:col-span-2 lg:mb-0">Os salões do Templo</h2>
        <CartaoTemplo href="/igreja" largo arte="/arte/cartoes/igreja.webp" titulo="Igreja">
          O Cristo está vivo em você e na criação. Dogmas, ofícios e dias santos.
        </CartaoTemplo>
        <CartaoTemplo href="/ressonancia" arte="/arte/cartoes/terra.webp" titulo="O coração da Terra">
          A batida do planeta e a música que nasce dela.
        </CartaoTemplo>
        <CartaoTemplo href="/templo/escuta" arte="/arte/cartoes/terra.webp" titulo="Escuta dos cristais">
          Transforme o som de um toque em uma experiência de escuta.
        </CartaoTemplo>
        <CartaoTemplo href="/selo" arte="/arte/cartoes/mapa.webp" titulo="Meu Mapa Astral">
          Descubra sua identidade cósmica, os ciclos da sua alma e seus potenciais.
        </CartaoTemplo>
        <CartaoTemplo href="/templo/lua" arte="/arte/cartoes/lua.webp" titulo="Fases da Lua">
          Influências, rituais e práticas para o ciclo atual.
        </CartaoTemplo>
        <CartaoTemplo href="/templo/calendario" arte="/arte/cartoes/calendario.webp" titulo="Calendário Esotérico">
          Arcanjos, influências planetárias e orientações diárias.
        </CartaoTemplo>
        {alquimia && <BotaoLink href="/alquimia" variante="sutil">Alquimia Real</BotaoLink>}
      </section>

      <div className="space-y-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Palavras de Anúbis</h2>
          <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">Ver o fórum</Link>
        </div>
        {posts && posts.length > 0 ? (
          <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/forum/p/${p.id}`} className="block py-3 hover:bg-carvao/60">
                  <span className="font-titulo text-[0.75rem] tracking-[0.18em] text-bronze uppercase">{p.tipo === "momento" ? "Palavra" : (TIPOS_POST[p.tipo as TipoPost] ?? p.tipo)}</span>
                  <p className="line-clamp-2 font-leitura text-lg wrap-anywhere text-pergaminho/95">{p.texto || "Uma imagem nova"}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-leitura text-lg text-cinza italic">Anúbis ainda não falou. Quando falar, aparece aqui.</p>
        )}
      </section>

      <SuaPorta portas={montarCaminho(atual, ts)} atual={cap.n} feitas={provasFeitas(atual, feitas)} total={provas.length || 3} pesar={pesar} completo={completo} />
      </div>
    </div>
  );
}
