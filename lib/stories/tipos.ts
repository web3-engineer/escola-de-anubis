import type { Autor } from "@/lib/forum/tipos";

/** Vídeo curto: o banco confere de novo (conferir_story). */
export const SEGUNDOS_STORY = 60;
export const MAX_LEGENDA = 200;
/** Quanto uma foto fica na tela. */
export const FOTO_MS = 6000;
export type Story = { id: string; tipo: "foto" | "video"; url: string; capa: string | null; legenda: string; criado_em: string; visto: boolean; gostei: boolean; vistas: number };
/** Quem tem story agora; `novos`: quantos eu ainda não vi. */
export type NaRoda = Autor & { novos: number; total: number };
export type Espectador = { pessoa: Autor; gostei: boolean };

/** Por onde começar: o primeiro que a pessoa não viu, ou do início se já viu todos. */
export const primeiroNovo = (l: Pick<Story, "visto">[]) => Math.max(0, l.findIndex((x) => !x.visto));

/** Quem vem depois: abrindo alguém com novidade, segue só pelas novidades; revendo, segue por todos. O meu story fica sozinho. */
export function filaDe(roda: NaRoda[], quem: string, eu: string): NaRoda[] {
  const i = roda.findIndex((p) => p.id === quem);
  if (i < 0) return [];
  if (quem === eu) return [roda[i]!];
  const soNovos = roda[i]!.novos > 0;
  return roda.slice(i).filter((p) => p.id !== eu && (!soNovos || p.novos > 0));
}
