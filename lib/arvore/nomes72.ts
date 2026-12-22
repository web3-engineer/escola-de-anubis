import { longitudeEm } from "@/lib/astro/mapa";
import { norm360 } from "@/lib/astro/signos";
import { paraUTC } from "@/lib/astro/tempo";
import type { Nascimento } from "./hebraico";

/**
 * Os 72 Nomes: três letras cada, tiradas de Êxodo 14:19–21 (três versículos de 72 letras, o do meio lido de trás para a frente).
 * Os trigramas são da tradição judaica medieval; a grafia com -el e -iah e o uso no nascimento são de Lenain (1823).
 * Letras sem as formas finais. Seis por signo, a partir de 0° de Áries. Três trigramas se repetem: a chave é o número.
 */
const NOMES: [trigrama: string, nome: string][] = [
  ["והו", "Vehuiah"], ["ילי", "Jeliel"], ["סיט", "Sitael"], ["עלמ", "Elemiah"], ["מהש", "Mahasiah"], ["ללה", "Lelahel"],
  ["אכא", "Achaiah"], ["כהת", "Cahethel"], ["הזי", "Haziel"], ["אלד", "Aladiah"], ["לאו", "Lauviah"], ["ההע", "Hahaiah"],
  ["יזל", "Iezalel"], ["מבה", "Mebahel"], ["הרי", "Hariel"], ["הקמ", "Hakamiah"], ["לאו", "Lauviah"], ["כלי", "Caliel"],
  ["לוו", "Leuviah"], ["פהל", "Pahaliah"], ["נלכ", "Nelchael"], ["ייי", "Ieiaiel"], ["מלה", "Melahel"], ["חהו", "Hahiuiah"],
  ["נתה", "Nith-Haiah"], ["האא", "Haaiah"], ["ירת", "Ierathel"], ["שאה", "Seheiah"], ["ריי", "Reiiel"], ["אומ", "Omael"],
  ["לכב", "Lecabel"], ["ושר", "Vasariah"], ["יחו", "Iehuiah"], ["להח", "Lehahiah"], ["כוק", "Chavakiah"], ["מנד", "Menadel"],
  ["אני", "Aniel"], ["חעמ", "Haamiah"], ["רהע", "Rehael"], ["ייז", "Ieiazel"], ["ההה", "Hahahel"], ["מיכ", "Mikael"],
  ["וול", "Veualiah"], ["ילה", "Ielahiah"], ["סאל", "Sealiah"], ["ערי", "Ariel"], ["עשל", "Asaliah"], ["מיה", "Mihael"],
  ["והו", "Vehuel"], ["דני", "Daniel"], ["החש", "Hahasiah"], ["עממ", "Imamiah"], ["ננא", "Nanael"], ["נית", "Nithael"],
  ["מבה", "Mebahiah"], ["פוי", "Poiel"], ["נממ", "Nemamiah"], ["ייל", "Ieialel"], ["הרח", "Harahel"], ["מצר", "Mitzrael"],
  ["ומב", "Umabel"], ["יהה", "Iah-hel"], ["ענו", "Anauel"], ["מחי", "Mehiel"], ["דמב", "Damabiah"], ["מנק", "Manakel"],
  ["איע", "Eiael"], ["חבו", "Habuhiah"], ["ראה", "Rochel"], ["יבמ", "Jabamiah"], ["היי", "Haiaiel"], ["מומ", "Mumiah"],
];

export type NomeDivino = { n: number; trigrama: string; nome: string };

/** O Nome do quinário (5°) em que está uma longitude, na ordem de Lenain. A Golden Dawn começava em 0° de Leão. */
export function nomeDoGrau(lon: number): NomeDivino {
  const n = Math.floor(norm360(lon) / 5) + 1;
  const [trigrama, nome] = NOMES[n - 1]!;
  return { n, trigrama, nome };
}

/** O Nome do Sol de nascimento; sem a hora, os dois possíveis quando o Sol trocou de quinário naquele dia. */
export function nomesDoNascimento(n: Nascimento): NomeDivino[] {
  const em = (hora: string) => nomeDoGrau(longitudeEm("sol", paraUTC(n.data, hora, n.fusoIana)));
  if (n.hora) return [em(n.hora)];
  const [inicio, fim] = [em("00:00"), em("23:59")];
  return inicio.n === fim.n ? [inicio] : [inicio, fim];
}
