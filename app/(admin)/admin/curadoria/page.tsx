import Link from "next/link";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { Avatar } from "@/components/forum/Avatar";
import { exigirAdmin } from "@/lib/sessao";
import { candidatos } from "@/lib/vender/consultas";
import type { Candidato } from "@/lib/vender/tipos";

export const metadata = { title: "Curadoria · Admin" };

const GRUPOS: { titulo: string; estado: Candidato["estado"]; vazio?: string }[] = [
  { titulo: "Em conversa", estado: "conversa", vazio: "Ninguém esperando agora. Quando alguém pedir para vender, você recebe um aviso." },
  { titulo: "Vendem na Escola", estado: "aceito" },
  { titulo: "Recusados", estado: "recusado" },
];

export default async function PainelCuradoria() {
  const s = await exigirAdmin();
  const lista = await candidatos(s.supabase);
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Curadoria</h1>
      <NavAdmin atual="/admin/curadoria" />
      <p className="mb-8 max-w-[62ch] font-leitura text-lg text-pergaminho/90">Quem quer vender em Recomendações conversa com vocês primeiro. Qualquer ADM responde e decide, e a pessoa vê sempre &ldquo;Escola de Anúbis&rdquo;, nunca o nome de quem escreveu.</p>
      <div className="space-y-9">
        {GRUPOS.map((g) => {
          const l = lista.filter((c) => c.estado === g.estado);
          if (!l.length && !g.vazio) return null;
          return (
            <section key={g.estado} aria-labelledby={g.estado}>
              <h2 id={g.estado} className="mb-3 font-titulo text-[1.15rem] text-ouro">{g.titulo}</h2>
              {!l.length && <p className="text-cinza">{g.vazio}</p>}
              <ul className="space-y-3">
                {l.map((c) => (
                  <li key={c.user_id}>
                    <Link href={`/admin/curadoria/${c.user_id}`} className="vidro flex items-center gap-4 p-4 transition-colors hover:border-ouro/50!">
                      <Avatar nome={c.nome_exibicao} url={c.avatar_url} tamanho={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-titulo text-pergaminho">{c.nome}</span>
                        <span className="block truncate text-sm text-cinza">{c.ultimo_texto}</span>
                      </span>
                      {c.esperando && <span className="shrink-0 rounded-full border border-ouro/60 px-3 py-1 text-xs text-ouro">Responder</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
