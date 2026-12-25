import Link from "next/link";
import { AvisosLoja } from "@/components/avisos/AvisosLoja";
import { AvisosForum } from "@/components/avisos/AvisosForum";
import { AjustesAvisos } from "@/components/avisos/AjustesAvisos";
import { ApagarConta } from "@/components/perfil/ApagarConta";
import { BotaoSair } from "@/components/perfil/BotaoSair";
import { PAGINA_INICIAL } from "@/lib/paginaInicial";
import { MeuPercurso } from "@/components/perfil/MeuPercurso";
import { Botao } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { atualizarVisibilidade } from "@/lib/perfil/acoes";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meu perfil" };

const OPCOES: [string, string][] = [
  ["sol", "Signo do Sol"],
  ["lua", "Signo da Lua"],
  ["asc", "Ascendente"],
  ["capitulo", "Capítulo do despertar"],
];

export default async function Perfil() {
  const s = await exigirMembro();
  const vis = s.perfil.visibilidade ?? {};
  const [{ data: prefs }, { count: inscricoes }, { count: afiliado }] = await Promise.all([
    s.supabase.from("notificacao_preferencias").select("lembrete_ativo, lembrete_hora, ceu_ativo, loja_ativo, forum_ativo").maybeSingle<{ lembrete_ativo: boolean; lembrete_hora: string; ceu_ativo: boolean; loja_ativo: boolean; forum_ativo: boolean }>(),
    s.supabase.from("push_inscricoes").select("id", { count: "exact", head: true }),
    // Filtra pelo dono: a política também deixa o admin ler os cadastros de todos.
    s.supabase.from("afiliados").select("id", { count: "exact", head: true }).eq("user_id", s.user.id),
  ]);
  return (
    <div className="tela-larga space-y-8">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] wrap-anywhere text-ouro">{s.perfil.nome_exibicao}</h1>
        {s.perfil.codinome && <p className="text-sm text-cinza">Entra com {s.perfil.codinome} · <Link href="/conta" className="underline-offset-4 hover:underline">trocar senha</Link></p>}
      </header>

      {/* Tablet deitado e computador: os cartões correm em duas colunas. */}
      <div className="colunas">
      <MeuPercurso s={s} />

      <Painel>
        <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">Seu perfil na tribo</h2>
        <p className="mb-4 font-leitura text-lg text-pergaminho/95">Foto, nome, sobre você e o que ama estudar.</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/perfil/editar" className="text-ouro underline-offset-4 hover:underline">Editar perfil</Link>
          <Link href={`/membro/${s.user.id}`} className="text-ouro underline-offset-4 hover:underline">Ver meu perfil</Link>
        </div>
      </Painel>

      <Painel>
        <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">Nascimento</h2>
        <p className="mb-4 font-leitura text-lg text-pergaminho/95">Corrigir data, hora ou cidade recalcula o seu Selo.</p>
        <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Editar nascimento</Link>
        <Link href="/selo/arvore" className="mt-4 block text-sm text-cinza hover:text-pergaminho">Árvore de nascimento</Link>
      </Painel>

      <Painel>
        <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">O que os membros veem do seu mapa</h2>
        <p className="mb-4 font-leitura text-lg text-pergaminho/95">Por padrão, nada do seu mapa aparece no seu perfil público. Data, hora e cidade nunca aparecem.</p>
        <form action={atualizarVisibilidade} className="space-y-2">
          {OPCOES.map(([k, rotulo]) => (
            <label key={k} className="flex items-center gap-3 font-leitura text-lg text-pergaminho/95">
              <input type="checkbox" name={k} defaultChecked={vis[k] === true} className="accent-[var(--color-brasa)]" />
              {rotulo}
            </label>
          ))}
          <div className="pt-3"><Botao type="submit" variante="sutil">Salvar</Botao></div>
        </form>
      </Painel>

      <Painel>
        <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">Avisos</h2>
        <AjustesAvisos
          prefs={prefs ? { lembreteAtivo: prefs.lembrete_ativo, lembreteHora: String(prefs.lembrete_hora).slice(0, 5), ceuAtivo: prefs.ceu_ativo } : null}
          temInscricao={(inscricoes ?? 0) > 0}
        />
        <AvisosForum ativo={prefs?.forum_ativo ?? true} />
        <AvisosLoja ativo={prefs?.loja_ativo ?? true} temInscricao={(inscricoes ?? 0) > 0} />
      </Painel>

      {(afiliado ?? 0) > 0 && (
        <Painel>
          <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">Afiliado</h2>
          <p className="mb-4 font-leitura text-lg text-pergaminho/95">Corrigir dados de pagamento ou sair do programa.</p>
          <Link href="/perfil/afiliado" className="text-ouro underline-offset-4 hover:underline">Abrir dados de afiliado</Link>
        </Painel>
      )}

      <Painel>
        <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">Meus dados</h2>
        <p className="mb-4 font-leitura text-lg text-pergaminho/95">Baixe tudo o que a Escola guarda sobre você, em JSON.</p>
        <a href="/api/perfil/exportar" className="text-ouro underline-offset-4 hover:underline">Exportar meus dados</a>
      </Painel>

      {s.perfil.papel === "admin" && (
        <Painel><Link href="/admin" className="font-titulo text-ouro hover:underline">Painel do cuidador (admin)</Link></Painel>
      )}

      </div>

      <p className="text-center"><Link href={PAGINA_INICIAL} className="text-ouro underline-offset-4 hover:underline">Ver a página inicial da Escola</Link></p>

      <BotaoSair />

      <div id="apagar-conta" className="scroll-mt-24">
        <Painel className="border-brasa/40">
          <h2 className="mb-2 font-titulo text-[1.1rem] text-brasa">Apagar conta</h2>
          <ApagarConta afiliado={(afiliado ?? 0) > 0} suspenso={s.perfil.suspenso} />
        </Painel>
      </div>
    </div>
  );
}
