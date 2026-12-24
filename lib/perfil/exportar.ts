type Linha = Record<string, unknown>;
export type DadosExportacao = {
  perfil: Linha | null;
  nascimento: Linha | null;
  mapa: Linha | null;
  conversas: Linha[];
  mensagens: Linha[];
  posts: Linha[];
  comentarios: Linha[];
  diretas: Linha[];
  midias: Linha[];
  lives: Linha[];
  comentariosLive: Linha[];
  stories: Linha[];
  storiesVistos: Linha[];
  candidatura: Linha | null;
  ritual: Linha[];
  preferencias: Linha | null;
  inscricoes: Linha[];
  avisos: Linha[];
  caderno: Linha[];
  livros: Linha[];
  provas: Linha[];
  travessias: Linha[];
  pesagens: Linha[];
  etapas: Linha[];
  cuidados: Linha[];
  afiliado: { cadastro: Linha | null; links: Linha[]; vendas: Linha[]; ajustes: Linha[]; pagamentos: Linha[] };
};

const doDono = (uid: string, campo: string) => (l: Linha | null | undefined) => !!l && l[campo] === uid;

/** Só o domínio do serviço de push (ex.: fcm.googleapis.com); o endpoint inteiro e as chaves são segredos do aparelho. */
const servicoDe = (endpoint: unknown): string | null => {
  try {
    return new URL(String(endpoint)).hostname;
  } catch {
    return null;
  }
};

/** Programa de Afiliados: o cadastro só se for da pessoa, e só as linhas daquele cadastro. */
function afiliadosDe(a: DadosExportacao["afiliado"], uid: string) {
  const cadastro = doDono(uid, "user_id")(a.cadastro) ? a.cadastro : null;
  const doCadastro = (l: Linha) => cadastro !== null && l.afiliado_id === cadastro.id;
  return {
    cadastro,
    links: a.links.filter(doCadastro),
    vendas: a.vendas.filter(doCadastro),
    ajustes: a.ajustes.filter(doCadastro),
    pagamentos: a.pagamentos.filter(doCadastro),
  };
}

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
    // Os arquivos estão nas publicações; aqui, o registro de cada envio.
    videos_e_audios: d.midias.filter(doDono(uid, "dono")),
    lives: { transmissoes: d.lives.filter(doDono(uid, "dono")), comentarios: d.comentariosLive.filter(doDono(uid, "autor")) },
    // Só os que ainda estão no ar: depois de 24 horas eles são apagados.
    stories: { publicados: d.stories.filter(doDono(uid, "autor")), vistos: d.storiesVistos.filter(doDono(uid, "user_id")) },
    // Só o que a própria pessoa escreveu: o que recebeu é de quem enviou.
    mensagens_enviadas: d.diretas.filter(doDono(uid, "autor")),
    alquimia: { candidatura: doDono(uid, "user_id")(d.candidatura) ? d.candidatura : null },
    ritual: {
      tiragens: d.ritual.filter(doDono(uid, "user_id")),
      preferencias: doDono(uid, "user_id")(d.preferencias) ? d.preferencias : null,
      avisos: d.avisos.filter(doDono(uid, "user_id")),
      inscricoes: d.inscricoes.filter(doDono(uid, "user_id")).map((i) => ({ id: i.id, criado_em: i.criado_em, servico: servicoDe(i.endpoint) })),
    },
    caderno: d.caderno.filter(doDono(uid, "user_id")),
    // O registro de cada livro que a pessoa colocou; o texto é o do arquivo dela.
    livros_pessoais: d.livros.filter(doDono(uid, "user_id")),
    caminho: { provas: d.provas.filter(doDono(uid, "user_id")), travessias: d.travessias.filter(doDono(uid, "user_id")), estudos: d.etapas.filter(doDono(uid, "user_id")) },
    cuidados: d.cuidados.filter(doDono(uid, "user_id")),
    pesagens: d.pesagens.filter(doDono(uid, "user_id")),
    afiliados: afiliadosDe(d.afiliado, uid),
  };
}
