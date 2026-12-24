import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { PedirRascunho } from "@/components/testemunha/PedirRascunho";
import { Rascunho } from "@/components/testemunha/Rascunho";
import { SerTestemunha } from "@/components/testemunha/SerTestemunha";
import { Painel } from "@/components/ui/Painel";
import { exigirAdmin } from "@/lib/sessao";
import { painelTestemunha } from "@/lib/testemunha/consultas";

export const metadata = { title: "A Testemunha · Admin" };

const dataHora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

/** O que A Testemunha escreveu sobre o mundo espera aqui até alguém ler, corrigir e publicar. */
export default async function Testemunha() {
  const s = await exigirAdmin();
  const { conta, abertos, publicados, escrevendo, falhou } = await painelTestemunha(s);
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">A Testemunha</h1>
      <NavAdmin atual="/admin/testemunha" />
      <p className="mb-8 max-w-[60ch] font-leitura text-xl text-pergaminho/95">Todo dia de manhã, a IA procura o que o mundo viveu e escreve um rascunho com as fontes. Leia, corrija o que quiser e publique. Sem o seu sim, nada sai.</p>
      {!conta ? <SerTestemunha euSou={s.perfil.codinome ?? s.perfil.nome_exibicao} souAnubis={s.perfil.voz} /> : (
        <div className="max-w-[46rem]">
          <PedirRascunho escrevendo={escrevendo} falhou={falhou} temAberto={abertos.length > 0} />
          <ul className="mt-6 space-y-6">
            {abertos.map((r) => <li key={r.id}><Rascunho id={r.id} texto={r.texto} fontes={r.fontes} quando={dataHora(r.criado_em)} /></li>)}
          </ul>
          <h2 className="mt-12 mb-4 font-titulo text-xl text-ouro">Já publicado</h2>
          {publicados.length === 0 ? <p className="font-leitura text-lg text-cinza italic">Nada publicado ainda.</p> : (
            <ul className="space-y-3">
              {publicados.map((r) => (
                <li key={r.id}>
                  <Painel as="article" className="!p-4">
                    <p className="line-clamp-2 font-leitura text-lg text-pergaminho/95">{r.texto}</p>
                    <p className="mt-2 text-sm text-cinza">{dataHora(r.criado_em)}{r.post_id ? <Link href={`/forum/p/${r.post_id}`} className="ml-3 text-ouro hover:underline">Ver no Fórum</Link> : <span className="ml-3">Apagado do Fórum</span>}</p>
                  </Painel>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-10 text-sm text-cinza">Para publicar palavras suas em nome da Testemunha, entre com a conta <strong className="text-pergaminho">{conta.codinome}</strong> e use Publicar no Fórum.</p>
        </div>
      )}
    </div>
  );
}
