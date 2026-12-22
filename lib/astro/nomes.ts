import type { Corpo, Signo } from "./tipos";

export const NOME_SIGNO: Record<Signo, string> = {
  aries: "Áries", touro: "Touro", gemeos: "Gêmeos", cancer: "Câncer", leao: "Leão", virgem: "Virgem",
  libra: "Libra", escorpiao: "Escorpião", sagitario: "Sagitário", capricornio: "Capricórnio", aquario: "Aquário", peixes: "Peixes",
};

export const GLIFO_SIGNO: Record<Signo, string> = {
  aries: "♈︎", touro: "♉︎", gemeos: "♊︎", cancer: "♋︎", leao: "♌︎", virgem: "♍︎",
  libra: "♎︎", escorpiao: "♏︎", sagitario: "♐︎", capricornio: "♑︎", aquario: "♒︎", peixes: "♓︎",
};

export const NOME_CORPO: Record<Corpo, string> = {
  sol: "Sol", lua: "Lua", mercurio: "Mercúrio", venus: "Vênus", marte: "Marte",
  jupiter: "Júpiter", saturno: "Saturno", urano: "Urano", netuno: "Netuno", plutao: "Plutão",
};

export const GLIFO_CORPO: Record<Corpo, string> = {
  sol: "☉", lua: "☽", mercurio: "☿", venus: "♀", marte: "♂", jupiter: "♃", saturno: "♄", urano: "♅", netuno: "♆", plutao: "♇",
};

/** "Touro", ou "Touro ou Gêmeos" quando falta a hora e o corpo trocou de signo no dia. */
export const nomesDosSignos = (signos: Signo[]) => signos.map((s) => NOME_SIGNO[s]).join(" ou ");

/** "17° Escorpião" */
export const grauESigno = (grau: number, signo: Signo) => `${Math.floor(grau)}° ${NOME_SIGNO[signo]}`;
