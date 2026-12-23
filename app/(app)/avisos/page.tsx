import { abrirVideo } from "@/lib/estudos/acoes";
import { videosNaoLidos } from "@/lib/estudos/consultas";
import { MarcarTodas } from "@/components/avisos/MarcarTodas";
import { abrirAviso } from "@/lib/avisos/acoes";
import { formatarAviso, fusoDoMembro, listarAvisos } from "@/lib/avisos/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Avisos" };

export default async function Avisos() {
  const s = await exigirMembro();
  const [avisos, fuso, videos] = await Promise.all([listarAvisos(s.supabase), fusoDoMembro(s.supabase), videosNaoLidos(s.supabase)]);
  const agora = new Date();
  const naoLidas = avisos.filter((a) => a.lida_em === null).length + videos.length;
  const cartao = (a: (typeof avisos)[number]) => {
    const f = formatarAviso(a, agora, fuso);
    const lida = a.lida_em !== null;
    return (
      <li key={a.id}>
        <form action={abrirAviso}>
          <input type="hidden" name="id" value={a.id} />
          <input type="hidden" name="href" value={f.href ?? ""} />
          <button
            type="submit"
            className={`vidro block w-full px-4 py-3 text-left transition-colors hover:border-ouro/70 ${lida ? "border-bronze/25 bg-carvao/40" : "border-ouro/60 bg-carvao/80"}`}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className={`font-titulo text-[0.95rem] tracking-[0.05em] ${lida ? "text-cinza" : "text-ouro"}`}>{f.titulo}</span>
              <span className="shrink-0 text-xs text-cinza">{f.quando}</span>
            </span>
            <span className={`mt-1 block font-leitura text-lg ${lida ? "text-cinza" : "text-pergaminho/95"}`}>{f.corpo}</span>
            {!lida && <span className="sr-only">Não lido</span>}
          </button>
        </form>
      </li>
    );
  };
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Avisos</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Os lembretes da Escola ficam aqui, mesmo se o seu aparelho não recebe notificações.</p>
      </header>

      {avisos.length === 0 && videos.length === 0 ? (
        <p className="font-leitura text-lg text-cinza italic">Nenhum aviso por enquanto. Para ser lembrado do ritual, ligue o lembrete depois de tirar a sua carta.</p>
      ) : (
        <>
          <MarcarTodas desabilitado={naoLidas === 0} />
          <ul className="space-y-3">
            {/* O que a Escola mandou e a pessoa ainda não viu vem antes dos vídeos do canal. */}
            {avisos.filter((a) => a.lida_em === null).map(cartao)}
            {videos.map((v) => <li key={v.id}><form action={abrirVideo}><input type="hidden" name="id" value={v.id} /><button type="submit" className="vidro block w-full border-ouro/60 bg-carvao/80 px-4 py-3 text-left hover:border-ouro"><span className="font-titulo text-ouro">Novo vídeo da Escola</span><span className="mt-1 block font-leitura text-lg text-pergaminho/95">{v.titulo}</span><span className="sr-only">Não lido</span></button></form></li>)}
            {avisos.filter((a) => a.lida_em !== null).map(cartao)}
          </ul>
        </>
      )}
    </div>
  );
}
