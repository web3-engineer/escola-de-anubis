import Link from "next/link";
import { CartaoBalanca } from "@/components/balanca/CartaoBalanca";
import { CartaoRitual } from "@/components/mesa/CartaoRitual";
import { CartaoTemplo } from "@/components/templo/CartaoTemplo";
import { Hoje } from "@/components/templo/Hoje";
import { PergaminhoDoDia } from "@/components/templo/PergaminhoDoDia";
import { RetomarEstudos } from "@/components/templo/RetomarEstudos";
import { SuaPorta } from "@/components/templo/SuaPorta";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { NOME_FASE } from "@/lib/astro/luaDoDia";
import type { Mapa } from "@/lib/astro/tipos";
import { ultimaPesagem } from "@/lib/balanca/consultas";
import { lerTexto, listarObras, listarVerbetes } from "@/lib/biblioteca/carregar";
import { nomeTradicao } from "@/lib/biblioteca/tradicoes";
import { provasMarcadas, travessias } from "@/lib/caminho/consultas";
import { caminhoCompleto, montarCaminho, normalizarCapitulo, podePesar, provasFeitas } from "@/lib/caminho/estado";
import { porta } from "@/lib/caminho/portas";
import { lerCarta } from "@/lib/conteudo/tarot";
import { capitulo } from "@/lib/desperto/capitulos";
import { recomendarVerbete } from "@/lib/recomendar";
import { ultimaTiragem } from "@/lib/ritual/consultas";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import { exigirMembro } from "@/lib/sessao";
import { faseDoCiclo } from "@/lib/templo/dia";

export const metadata = { title: "Templo" };

const TIPO_POST: Record<string, string> = { relato3h: "Relato das 3h", sonho: "Sonho", avistamento: "Avistamento", reflexao: "Reflexão", caderno: "Caderno" };

function saudacao(nome: string) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()));
  if (h < 5) return `Ainda acordado, ${nome}?`;
  if (h < 12) return `Bom dia, ${nome}.`;
  if (h < 18) return `Boa tarde, ${nome}.`;
  return `Boa noite, ${nome}.`;
}

export default async function Templo() {
  const s = await exigirMembro();
  const atual = normalizarCapitulo(s.perfil.capitulo);
  const [{ data: chart }, { data: posts }, tiragem, feitas, ts, pesagem] = await Promise.all([
    s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>(),
    s.supabase.from("posts").select("id, tipo, texto, criado_em").eq("espaco", "forum").order("criado_em", { ascending: false }).limit(5),
    ultimaTiragem(s.supabase),
    provasMarcadas(s.supabase, s.user.id, atual),
    travessias(s.supabase, s.user.id),
    ultimaPesagem(s.supabase),
  ]);
  const completo = caminhoCompleto(atual, ts);
  const cartaDoRitual = tiragem ? lerCarta(tiragem.carta) : null;
  const fase = faseDoCiclo(new Date());
  const cap = capitulo(atual);
  const leitura = chart ? recomendarVerbete(chart.dados, cap.n, listarVerbetes()) : null;
  const nomesObras = Object.fromEntries(listarObras().map((o) => [o.obra, { titulo: o.titulo, capitulos: lerTexto(o.obra)?.capitulos.length ?? 0 }]));
  const nomesVerbetes = Object.fromEntries(listarVerbetes().map((v) => [v.slug, v.titulo]));
  const alquimia = s.perfil.alquimia_status === "aprovado" || s.perfil.papel === "admin";

  return (
    <div className="space-y-8">
      <TopoPagina
        titulo="Templo"
        subtitulo="Céu, Tempo e Consciência."
        imagem={{ src: "/arte/paginas/templo.webp", alt: "Salão do templo com Anúbis, a esfera armilar e o fogo sagrado", largura: 740, altura: 250 }}
      />

      <h2 className="text-center font-titulo text-[1.5rem] leading-tight tracking-[0.03em] wrap-anywhere text-ouro">{saudacao(s.perfil.nome_exibicao)}</h2>

      <div className="space-y-3">
        <CartaoTemplo href="/igreja" arte="/arte/cartoes/igreja.webp" titulo="Igreja">
          O Cristo está vivo em você e na criação. Dogmas, ofícios e dias santos.
        </CartaoTemplo>
        <CartaoTemplo href="/selo" arte="/arte/cartoes/mapa.webp" titulo="Meu Mapa Astral">
          Descubra sua identidade cósmica, os ciclos da sua alma e seus potenciais.
        </CartaoTemplo>
        <CartaoTemplo href="/templo/lua" arte="/arte/cartoes/lua.webp" titulo="Fase da Lua">
          A lua agora: <span className="text-ouro">{NOME_FASE[fase]}</span>
          <span className="mt-0.5 block">Influências, rituais e práticas para o ciclo atual.</span>
        </CartaoTemplo>
        <CartaoTemplo href="/templo/calendario" arte="/arte/cartoes/calendario.webp" titulo="Calendário Esotérico">
          Arcanjos, influências planetárias e orientações diárias.
        </CartaoTemplo>
      </div>

      <Hoje />

      <SuaPorta
        portas={montarCaminho(atual, ts)}
        atual={cap.n}
        feitas={provasFeitas(atual, feitas)}
        total={porta(atual)?.provas.length ?? 3}
        pesar={!completo && podePesar(atual, feitas)}
        completo={completo}
      />

      <CartaoRitual ultima={tiragem && cartaDoRitual ? { dia: tiragem.dia, criadaEm: tiragem.criado_em, titulo: tituloDaCarta(cartaDoRitual.titulo, tiragem.invertida), arte: `/arte/tarot/${String(cartaDoRitual.n).padStart(2, "0")}.png`, invertida: tiragem.invertida } : null} />

      <CartaoBalanca ultima={pesagem ? { dia: pesagem.dia } : null} />

      <Painel as="article" className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="font-titulo text-lg text-ouro">A Loja</h2><p className="font-leitura text-lg text-cinza">Boas compras</p></div>
        <BotaoLink href="/loja" variante="sutil">Conhecer a loja</BotaoLink>
      </Painel>

      <PergaminhoDoDia />

      <RetomarEstudos obras={nomesObras} verbetes={nomesVerbetes} />

      {leitura && (
        <Painel as="article">
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">LEITURA PARA VOCÊ · {nomeTradicao(leitura.tradicao).toUpperCase()}</p>
          <h2 className="mt-1 font-titulo text-[1.35rem] text-ouro">{leitura.titulo}</h2>
          <p className="mt-2 font-leitura text-lg text-pergaminho/95">{leitura.resumo}</p>
          <Link href={`/biblioteca/v/${leitura.slug}`} className="mt-3 inline-block text-sm text-ouro underline-offset-4 hover:underline">
            Ler o verbete
          </Link>
        </Painel>
      )}

      <div className="flex flex-wrap gap-3">
        <BotaoLink href="/oraculo/perguntar">Perguntar ao Oráculo</BotaoLink>
        <BotaoLink href="/selo" variante="sutil">Meu Selo</BotaoLink>
        {alquimia && <BotaoLink href="/alquimia" variante="sutil">Alquimia Real</BotaoLink>}
      </div>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Da tribo</h2>
          <Link href="/forum" className="text-sm text-cinza hover:text-pergaminho">Ver o fórum</Link>
        </div>
        {posts && posts.length > 0 ? (
          <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/forum/p/${p.id}`} className="block py-3 hover:bg-carvao/60">
                  <span className="font-titulo text-[0.75rem] tracking-[0.18em] text-bronze uppercase">{TIPO_POST[p.tipo] ?? p.tipo}</span>
                  <p className="line-clamp-2 font-leitura text-lg wrap-anywhere text-pergaminho/95">{p.texto}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-leitura text-lg text-cinza italic">Ninguém escreveu ainda. O primeiro relato pode ser o seu.</p>
        )}
      </section>
    </div>
  );
}
