type Linha = Record<string, unknown>;
export type DadosExportacao = {
  perfil: Linha | null;
  nascimento: Linha | null;
  mapa: Linha | null;
  conversas: Linha[];
  mensagens: Linha[];
  posts: Linha[];
  comentarios: Linha[];
  candidatura: Linha | null;
};

const doDono = (uid: string, campo: string) => (l: Linha | null | undefined) => !!l && l[campo] === uid;

/** Exportação LGPD: tudo o que é da pessoa, filtrado de novo aqui (além do RLS) para nunca levar dado alheio. */
export function montarExportacao(d: DadosExportacao, uid: string, agora = new Date()) {
  return {
    gerado_em: agora.toISOString(),
    aviso: "Seus dados na Escola de Anúbis. Para apagar tudo, use Perfil → Apagar conta.",
    perfil: doDono(uid, "id")(d.perfil) ? d.perfil : null,
    nascimento: doDono(uid, "user_id")(d.nascimento) ? d.nascimento : null,
    mapa: doDono(uid, "user_id")(d.mapa) ? d.mapa : null,
    oraculo: { conversas: d.conversas.filter(doDono(uid, "user_id")), mensagens: d.mensagens.filter(doDono(uid, "user_id")) },
    forum: { posts: d.posts.filter(doDono(uid, "autor")), comentarios: d.comentarios.filter(doDono(uid, "autor")) },
    alquimia: { candidatura: doDono(uid, "user_id")(d.candidatura) ? d.candidatura : null },
  };
}
