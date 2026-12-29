import { lerTexto, listarObras } from "../lib/biblioteca/carregar.ts";
import { lerLivro } from "../lib/livros/guarda.ts";
import { emCapitulos, obraDoLivro } from "../lib/livros/tipos.ts";
import { cabe } from "../lib/midia/disco.ts";
import { criarClienteAdmin } from "../lib/supabase/admin.ts";
import { limitesVoz } from "../lib/voz/cota.ts";
import { alguemOuvindo, espacoUsado, guardarAudio, temAudio } from "../lib/voz/guardado.ts";
import { ehMadrugada, gravarMadrugada, type LivroParaGravar } from "../lib/voz/madrugada.ts";
import { motoresDeVoz } from "../lib/voz/motor.ts";

/** Só os livros da Escola: os que vêm no app e os que o ADM pôs para todos (sem dono). Os livros pessoais nunca entram. */
export async function livrosDaEscola(): Promise<LivroParaGravar[]> {
  const doApp = listarObras().map(({ obra }) => ({ obra, idioma: "pt", capitulos: lerTexto(obra)!.capitulos }));
  const { data, error } = await criarClienteAdmin().from("livros_pessoais").select("id, idioma").is("user_id", null).order("criado_em");
  if (error) throw new Error(error.message);
  const doAdm = [];
  for (const { id, idioma } of data as { id: string; idioma: string }[]) {
    // Um livro tirado agora há pouco já não tem texto: segue sem ele.
    const capitulos = await lerLivro(null, id).then(emCapitulos, () => null);
    if (capitulos) doAdm.push({ obra: obraDoLivro(id), idioma, capitulos });
  }
  return [...doApp, ...doAdm].map((l) => ({ ...l, capitulos: l.capitulos.map((c) => c.secoes.map((s) => ({ ancora: s.ancora, texto: s.traducao }))) }));
}

/** Uma noite de gravação. Fora da madrugada, ou sem o motor de voz, não faz nada. */
export async function vozDaMadrugada(parar: () => boolean) {
  if (!process.env.VOZ_URL || !ehMadrugada(new Date())) return;
  const { alvoBytes } = limitesVoz();
  const r = await gravarMadrugada({
    livros: livrosDaEscola,
    motores: motoresDeVoz(),
    audios: { tem: temAudio, guardar: guardarAudio },
    ocupado: alguemOuvindo,
    // Deixa lugar para as outras vozes e para os livros de cada pessoa: assim a limpeza não apaga o que a noite gravou.
    temEspaco: async () => (await espacoUsado()) < alvoBytes * 0.8 && (await cabe(50 * 1024 * 1024)),
    agora: () => new Date(),
    parar,
    esperar: () => new Promise((ok) => setTimeout(ok, 5000)),
  });
  if (r.gravados || r.falhas) console.info("Voz da madrugada", r);
}
