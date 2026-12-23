/** Um som de cada vez: quando um vídeo ou áudio começa a falar, o que estava falando para. */
let atual: HTMLMediaElement | null = null;
export function assumirSom(e: HTMLMediaElement) {
  if (atual && atual !== e) atual.pause();
  atual = e;
}
export const soltarSom = (e: HTMLMediaElement) => { if (atual === e) atual = null; };

/** Quem ligou o som num vídeo quer ouvir os próximos também, até desligar. */
let comSom = false;
export const querSom = () => comSom;
export const lembrarSom = (v: boolean) => { comSom = v; };
