import Link from "next/link";
import { FundoTemplo } from "@/components/fundo/FundoTemplo";
import { CartaoBalanca } from "@/components/balanca/CartaoBalanca";
import { CartaoRitual } from "@/components/mesa/CartaoRitual";
import { Lua } from "@/components/ornamentos/Lua";
import { PergaminhoDoDia } from "@/components/templo/PergaminhoDoDia";
import { RetomarEstudos } from "@/components/templo/RetomarEstudos";
import { SuaPorta } from "@/components/templo/SuaPorta";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import { luaDoDia, NOME_FASE } from "@/lib/astro/luaDoDia";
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
  const lua = luaDoDia(new Date());
  const cap = capitulo(atual);
  const leitura = chart ? recomendarVerbete(chart.dados, cap.n, listarVerbetes()) : null;
  const nomesObras = Object.fromEntries(listarObras().map((o) => [o.obra, { titulo: o.titulo, capitulos: lerTexto(o.obra)?.capitulos.length ?? 0 }]));
  const nomesVerbetes = Object.fromEntries(listarVerbetes().map((v) => [v.slug, v.titulo]));
  const alquimia = s.perfil.alquimia_status === "aprovado" || s.perfil.papel === "admin";

  return (
    <div className="relative isolate space-y-8">
      <FundoTemplo />
      <header className="relative min-h-[min(85vw,24rem)] md:min-h-[26rem]">
        <h1 className="font-titulo text-[1.9rem] leading-tight tracking-[0.03em] wrap-anywhere text-ouro md:max-w-[16ch]">{saudacao(s.perfil.nome_exibicao)}</h1>
      </header>

      <SuaPorta
        portas={montarCaminho(atual, ts)}
        atual={cap.n}
        feitas={provasFeitas(atual, feitas)}
        total={porta(atual)?.provas.length ?? 3}
        pesar={!completo && podePesar(atual, feitas)}
        completo={completo}
      />

      <CartaoRitual ultima={tiragem && cartaDoRitual ? { dia: tiragem.dia, titulo: tituloDaCarta(cartaDoRitual.titulo, tiragem.invertida) } : null} />

      <CartaoBalanca ultima={pesagem ? { dia: pesagem.dia } : null} />

      <Painel as="article" className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="font-titulo text-lg text-ouro">A Loja</h2><p className="font-leitura text-lg text-cinza">Boas compras</p></div>
        <BotaoLink href="/loja" variante="sutil">Conhecer a loja</BotaoLink>
      </Painel>

      <PergaminhoDoDia />

      <RetomarEstudos obras={nomesObras} verbetes={nomesVerbetes} />

      <Painel className="flex items-center gap-5">
        <Lua className="h-20 w-20 shrink-0" />
        <div>
          <p className="font-titulo text-lg tracking-[0.05em] text-ouro">
            {NOME_FASE[lua.fase]} em {NOME_SIGNO[lua.signo]}
          </p>
          <p className="text-sm text-cinza">{Math.round(lua.iluminacao * 100)}% iluminada hoje</p>
        </div>
      </Painel>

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
