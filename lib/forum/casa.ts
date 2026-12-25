import type { Perfil } from "@/lib/sessao";

/** Os nomes das vozes da casa são só delas. A mesma regra do banco (public.nome_da_casa). */
const NOMES = [
  "anubis", "anubisoficial", "oficialanubis", "deusanubis", "atestemunha", "atestemunhaoficial", "testemunhaoficial",
  "nefertite", "nefertiteoficial", "oficialnefertite", "rainhanefertite", "nefertiti", "nefertitioficial", "rainhanefertiti",
];
export const NOME_DA_CASA = "Anúbis";
/** A personagem que os ADMs conduzem pelo painel. O banco não deixa ninguém mais usar este nome. */
export const NEFERTITE = "Nefertite";
export const ehNomeDaCasa = (nome: string) => NOMES.includes(nome.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, ""));
export const NOME_RESERVADO = "Este nome é de uma conta da Escola. Escolha outro ou acrescente algo a ele.";

/** Só ADM e as vozes da casa publicam no feed. A mesma regra do banco (public.publica_no_feed). */
export const podePublicar = (p: Pick<Perfil, "papel" | "voz" | "testemunha" | "suspenso">) => !p.suspenso && (p.papel === "admin" || p.voz || p.testemunha);

/** O que a pessoa publica aparece no feed da Escola? Há ADM que fala só no próprio perfil. A mesma regra do banco (public.vozes_do_feed). */
export const falaNoFeed = (p: Pick<Perfil, "papel" | "voz" | "testemunha" | "suspenso" | "fora_do_feed">) => podePublicar(p) && (!p.fora_do_feed || p.voz || p.testemunha);
