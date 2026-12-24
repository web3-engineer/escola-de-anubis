import { SIGNOS, type Signo } from "@/lib/astro/tipos";
import type { Parada, Viagem } from "./roteiroDoSelo";
import { LINHAS } from "./catalogo";
import { brilho, desenharEstrelas, LILAS, lua } from "./desenho";
import { criarFundo } from "./gl";
import { estrelas } from "./momento";
import { entre as entreQuadros, sonsDaParada, TEMPO, type Soar } from "./sons";
import { aplicar, centroDe, direcao, entre, mirar, norma, projetar, somar, vetorial, type V3 } from "./projecao";

/**
 * A viagem pelo Selo: a câmera voa de um lugar a outro do céu e em cada um se anima uma parte da pessoa.
 * Os signos aparecem na constelação que lhes deu o nome (o zodíaco dos signos e o das estrelas não coincidem mais grau a grau).
 */
export type { Viagem } from "./roteiroDoSelo";

const SIGLA: Record<Signo, string> = { aries: "Ari", touro: "Tau", gemeos: "Gem", cancer: "Cnc", leao: "Leo", virgem: "Vir", libra: "Lib", escorpiao: "Sco", sagitario: "Sgr", capricornio: "Cap", aquario: "Aqr", peixes: "Psc" };
const INCLINA = (23.4393 * Math.PI) / 180;
/** Polo da eclíptica: o alto da tela durante a viagem, para o zodíaco correr deitado. */
const POLO: V3 = [0, -Math.sin(INCLINA), Math.cos(INCLINA)];
const NUCLEO = direcao(266.4, -29);
const CAMINHO = direcao(310, 42);

type Trecho = { a: V3; b: V3 };
export const tracosDe = (s: Signo): Trecho[] =>
  (LINHAS[SIGLA[s]] ?? []).flatMap((t) => Array.from({ length: t.length / 2 - 1 }, (_, i) => ({ a: direcao(t[i * 2]!, t[i * 2 + 1]!), b: direcao(t[i * 2 + 2]!, t[i * 2 + 3]!) })));
const pontosDe = (ts: Trecho[]) => ts.flatMap(({ a, b }) => [a, b]);

const limitar = (v: number) => Math.max(0, Math.min(1, v));
const suave = (v: number) => v * v * (3 - 2 * v);
/** Fração vivida de um trecho da cena que começa em `de` e dura `dur` segundos. */
const vez = (t: number, de: number, dur: number) => limitar((t - de) / dur);

/** Segundos de voo até a parada, e o instante em que ela já se explica. */
export const VOO = 2.6;
export const POUSO = 3.4;
export const FINAL = 11;

type Quadra = { frente: V3; cima: V3; my: number; alvo: V3 };

/** Onde a câmera para: a constelação inteira cabe na parte de cima da tela, e o texto fica embaixo. */
export function enquadrar(p: Parada | "selo", w: number, h: number): Quadra {
  if (p === "selo") return { frente: POLO, cima: [1, 0, 0], my: (w < h ? 1.6 : 1.72) * (w < h ? h / w : 1), alvo: POLO };
  const alto = h < 720 ? 0.42 : 0.36;
  const deSigno = "signos" in p;
  const pontos = deSigno ? pontosDe(p.signos.flatMap(tracosDe)) : [];
  const alvo = deSigno ? centroDe(pontos) : p.tipo === "raio" ? NUCLEO : CAMINHO;
  let my = 0.42;
  if (deSigno) {
    const reta = mirar(alvo, POLO);
    const vistos = pontos.map((v) => projetar(aplicar(reta, v))!);
    const [ex, ey] = [0, 1].map((k) => Math.max(...vistos.map((v) => Math.abs(v[k]!)))) as [number, number];
    my = Math.max(0.2, ey / 0.4, (ex * h) / w / 0.86);
  }
  // Baixa o olhar até o alvo subir para o alto da tela.
  const desce = 2 * Math.atan(alto * my);
  return { frente: somar(alvo, mirar(alvo, POLO)[1], Math.cos(desce), -Math.sin(desce)), cima: POLO, my, alvo };
}

/** O centro de cada signo no anel de constelações, para as marcas do Selo caírem dentro dele. */
export function lugarNoAnel(lon: number): V3 {
  const i = Math.floor((((lon % 360) + 360) % 360) / 30);
  const dentro = ((((lon % 360) + 360) % 30) - 15) / 30;
  const c = (k: number) => centroDe(pontosDe(tracosDe(SIGNOS[(k + 12) % 12]!)));
  return entre(c(i), c(i + Math.sign(dentro)), Math.abs(dentro));
}

const COR_RAIO = ["255 92 70", "96 150 255", "92 224 150", "255 214 96", "255 158 72", "255 132 178", "184 120 255"];

type Opcoes = { fundo: HTMLCanvasElement; tracos: HTMLCanvasElement; viagem: Viagem; /** Segundos até o portal se abrir: a câmera só parte ali. */ atraso?: number; /** Quanto dura a última cena. */ final?: number; aoPousar: (i: number) => void; aoFim: () => void; /** A energia que corre pelas linhas, para quem quiser ouvi-la. */ soar?: Soar };

/** `ir(i)` leva à parada i; depois da última, o Selo inteiro se fecha no céu e a viagem termina. */
export function iniciarViagem({ fundo, tracos, viagem, atraso = 0, final = FINAL, aoPousar, aoFim, soar }: Opcoes) {
  const todas = estrelas();
  const gl = criarFundo(fundo, todas);
  if (!gl) fundo.style.background = "radial-gradient(120% 45% at 30% 40%, #3b1468, transparent), radial-gradient(90% 40% at 85% 62%, #4a1a6e, transparent), #0a0418";
  const c = tracos.getContext("2d");
  const cenas: (Parada | "selo")[] = [...viagem.paradas, "selo"];
  const anel = SIGNOS.map(tracosDe);
  const linhas = cenas.map((p) => (p !== "selo" && "signos" in p ? p.signos.flatMap(tracosDe) : []));
  const deHoje = (viagem.agora ?? []).map((m) => ({ ...m, v: lugarNoAnel(m.lon) }));
  const sons = cenas.map((p, i) => (soar ? sonsDaParada(p, linhas[i]!.length, viagem.marcas.length) : []));
  const marcas = viagem.marcas.map((m) => ({ ...m, v: lugarNoAnel(m.lon) })).sort((a, b) => a.lon - b.lon);
  let w = 1;
  let h = 1;
  let quadras: Quadra[] = [];
  const medir = () => {
    [w, h] = [tracos.clientWidth, tracos.clientHeight];
    const d = Math.min(window.devicePixelRatio || 1, 2);
    tracos.width = Math.round(w * d);
    tracos.height = Math.round(h * d);
    c?.setTransform(d, 0, 0, d, 0, 0);
    gl?.medir();
    quadras = cenas.map((p) => enquadrar(p, w, h));
  };
  medir();
  window.addEventListener("resize", medir);

  let atual = 0;
  let anterior = -1;
  let t = -atraso; // desde que se partiu para a parada atual
  let tAnterior = 0;
  let s = 0;
  let lentos = 0;
  let pousou = false;
  /** O olhar de um instante da cena atual: sai da anterior, se afasta um pouco no caminho e chega. */
  const olharEm = (tc: number) => {
    const b = quadras[atual]!;
    const a = quadras[anterior] ?? { ...b, frente: norma(somar(b.frente, vetorial(POLO, b.frente), 1, 1.1)), my: b.my * 2.6 };
    const dur = cenas[atual] === "selo" ? VOO + 1.2 : VOO;
    const k = suave(suave(limitar(tc / dur)));
    const longe = anterior < 0 || cenas[atual] === "selo" ? 0 : 0.75 * Math.sin(Math.PI * k);
    const respira = 1 - 0.05 * suave(limitar((tc - dur) / 14));
    return { m: mirar(entre(a.frente, b.frente, k), somar(a.cima, b.cima, 1 - k, k)), my: (a.my * (b.my / a.my) ** k + longe * 0.5) * respira };
  };

  let quadro = 0;
  let ultimo: number | undefined;
  const passo = (agora: number) => {
    const passou = (agora - (ultimo ?? agora)) / 1000;
    ultimo = agora;
    const dt = Math.min(0.1, passou);
    s += dt;
    const antesT = t;
    t += dt;
    tAnterior += dt;
    lentos = Math.max(0, lentos + (passou > 0.034 ? 1 : -1));
    if (lentos > 12) {
      lentos = 0;
      gl?.aliviar();
    }
    const { m, my } = olharEm(t);
    const mx = (my * w) / h;
    const tela = (v: V3) => {
      const p = projetar(aplicar(m, v));
      return p && ([w * (0.5 + (0.5 * p[0]) / mx), h * (0.5 - (0.5 * p[1]) / my)] as [number, number]);
    };
    for (const som of entreQuadros(sons[atual]!, antesT, t)) {
      const p = som.trecho === undefined ? null : tela(linhas[atual]![som.trecho]!.b);
      soar!(p ? { ...som, lado: (p[0] / w) * 2 - 1 } : som);
    }
    const cena = cenas[atual]!;
    const some = 1 - vez(t, 0, 0.7);
    const tipo = (i: number) => (cenas[i] === "selo" || !cenas[i] ? undefined : (cenas[i] as Parada).tipo);
    // O chão só existe para o Ascendente: é o signo que nascia no horizonte.
    const chao = tipo(atual) === "asc" ? suave(vez(t, 0.6, 1.8)) : tipo(anterior) === "asc" ? 1 - suave(vez(t, 0, 1.2)) : 0;
    const sobe = (-22 + 34.5 * suave(vez(t, 1, 3.4))) * (Math.PI / 180);
    const alt = tipo(atual) === "asc" ? sobe - 2 * Math.atan((h < 720 ? 0.42 : 0.36) * my) : 0.1;
    const cor = cena !== "selo" && cena.tipo === "raio" ? COR_RAIO[cena.n - 1]!.split(" ").map((x) => Number(x) / 255) : [1, 0.7, 0.3];
    const banho = tipo(atual) === "raio" ? 0.55 * suave(vez(t, 4, 1.8)) : tipo(atual) === "sol" ? 0.3 * suave(vez(t, 2, 1.6)) : 0;
    const antes = t < VOO + 1.4 && gl ? olharEm(Math.max(0, t - 0.16)).m : undefined;
    const astroDe = (i: number, tc: number, alfa: number) => {
      const qual = tipo(i);
      const p = (qual === "sol" || qual === "lua") && tela(quadras[i]!.alvo);
      if (!p || alfa <= 0) return undefined;
      const nasce = suave(vez(tc, 1.9, 1.7));
      const raio = Math.min(w * 0.13, h * 0.075) * (0.35 + 0.65 * nasce);
      return { lua: qual === "lua", x: (p[0] / w) * 2 - 1, y: 1 - (p[1] / h) * 2, raio, alfa: nasce * alfa, fase: ((180 - viagem.luaAoSol) * Math.PI) / 180, rumo: 0, px: p };
    };
    const astro = astroDe(atual, t, 1) ?? astroDe(anterior, tAnterior, some);
    const luz = suave(limitar(s / 1.2));
    gl?.desenhar({ olhar: m, antes, zenite: [0, Math.cos(alt), Math.sin(alt)], meia: [mx, my], giro: 0, rastro: 0, t: s, luz, chao, aurora: tipo(atual) === "asc" ? suave(vez(t, 1.6, 2)) : tipo(anterior) === "asc" ? chao : 0, tom: [cor[0]!, cor[1]!, cor[2]!, banho], astro });

    if (c) {
      c.clearRect(0, 0, w, h);
      c.lineCap = "round";
      if (!gl) {
        const plano = { olhar: m, horizonte: mirar([1, 0, 0], [0, 0, 1]), w, h, meia: [mx, my] as const, linhas: 0, corpos: 0, fonte: "" };
        desenharEstrelas(c, plano, todas, 0, luz, false);
        if (astro) {
          brilho(c, astro.px, astro.raio * 3, astro.lua ? "190 160 255" : "255 170 80", 0.8 * astro.alfa);
          if (astro.lua) lua(c, astro.px, astro.raio, (1 + Math.cos(astro.fase)) / 2, astro.fase < 0 ? Math.PI : 0, astro.alfa);
          else brilho(c, astro.px, astro.raio * 1.3, "255 236 190", astro.alfa);
        }
      }
      if (anterior >= 0 && some > 0) desenharParada(anterior, tAnterior, some);
      desenharParada(atual, t, 1);
    }

    function desenharParada(i: number, tc: number, alfa: number) {
      const p = cenas[i]!;
      if (p === "selo") return desenharSelo(tc);
      if ("signos" in p) riscar(linhas[i]!, vez(tc, ...TEMPO.risca), alfa * (p.tipo === "nodo" ? 0.6 : 1), chao > 0.5 && p.tipo === "asc" ? 1 : 0);
      if (astro && (p.tipo === "sol" || p.tipo === "lua")) {
        // O astro passa na frente das linhas da constelação.
        c!.save();
        c!.globalCompositeOperation = "destination-out";
        c!.globalAlpha = astro.alfa;
        c!.fillStyle = "#000";
        c!.beginPath();
        c!.arc(...astro.px, astro.raio, 0, Math.PI * 2);
        c!.fill();
        c!.restore();
      }
      if (p.tipo === "nodo") cruzamento(quadras[i]!.alvo, tc, alfa);
      if (p.tipo === "raio") seteRaios(p.n, tc, alfa, quadras[i]!.alvo);
      if (p.tipo === "capitulo") caminho(p.n, tc, alfa);
    }
    function riscar(ts: Trecho[], k: number, alfa: number, comChao = 0, cor = LILAS) {
      if (k <= 0 || alfa <= 0) return;
      ts.forEach((tr, i) => {
        const f = limitar(suave(k) * ts.length - i);
        const [a, b] = [tela(tr.a), tela(tr.b)];
        if (f === 0 || !a || !b) return;
        const acima = comChao ? limitar((Math.min(aplicar(m, tr.a)[1] * Math.cos(alt) + aplicar(m, tr.a)[2] * Math.sin(alt), aplicar(m, tr.b)[1] * Math.cos(alt) + aplicar(m, tr.b)[2] * Math.sin(alt)) + 0.02) / 0.06) : 1;
        const ate: [number, number] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        for (const [larg, op] of [[6, 0.14], [1.3, 0.85]] as const) {
          c!.beginPath();
          c!.moveTo(...a);
          c!.lineTo(...ate);
          c!.lineWidth = larg;
          c!.strokeStyle = `rgb(${cor} / ${op * alfa * acima})`;
          c!.stroke();
        }
        if (k < 1) for (const e of f < 1 ? [ate] : []) brilho(c!, e, 14, "255 240 214", 0.95 * alfa * acima);
        else for (const e of [a, b]) brilho(c!, e, 7, "240 228 255", 0.55 * alfa * acima);
      });
    }
    /** O nodo é onde o caminho da Lua corta o caminho do Sol: os dois arcos correm até se encontrar. */
    function cruzamento(alvo: V3, tc: number, alfa: number) {
      const lado = vetorial(alvo, POLO);
      const k = suave(vez(tc, ...TEMPO.arcos));
      const raio = 1.35 * 2 * Math.atan(mx);
      for (const [incl, cor] of [[-0.1, "255 206 120"], [0.32, "196 170 255"]] as const) {
        const rumo = somar(lado, POLO, Math.cos(incl), Math.sin(incl));
        for (const sinal of [-1, 1]) {
          const pts = Array.from({ length: 33 }, (_, j) => {
            const a = sinal * raio * (1 - (j / 32) * k);
            return tela(somar(alvo, rumo, Math.cos(a), Math.sin(a)));
          });
          for (const [larg, op] of [[8, 0.12], [1.6, 0.9]] as const) {
            c!.beginPath();
            pts.forEach((p) => p && c!.lineTo(...p));
            c!.lineWidth = larg;
            c!.strokeStyle = `rgb(${cor} / ${op * alfa * limitar(k * 4)})`;
            c!.stroke();
          }
          const ponta = pts.at(-1);
          if (ponta && k < 1 && k > 0) brilho(c!, ponta, 18, cor, alfa);
        }
      }
      const p = tela(alvo);
      const acende = vez(tc, TEMPO.encontra, 0.9);
      if (!p || acende === 0) return;
      const pulso = 1 + 0.08 * Math.sin(s * 2.2);
      brilho(c!, p, 84 * suave(acende) * pulso, "255 168 84", 0.75 * alfa);
      onda(p, tc - TEMPO.encontra, alfa, "255 226 170");
      glifo("☊", p[0], p[1], 40, acende * alfa);
    }
    /** Da mesma luz saem sete raios; seis se recolhem e o da pessoa fica. */
    function seteRaios(n: number, tc: number, alfa: number, alvo: V3) {
      const p = tela(alvo);
      if (!p) return;
      const nasce = suave(vez(tc, 1.6, 1));
      const abre = suave(vez(tc, ...TEMPO.abre));
      const escolhe = suave(vez(tc, ...TEMPO.escolhe));
      c!.save();
      c!.globalCompositeOperation = "lighter";
      c!.translate(...p);
      for (let i = 0; i < 7; i++) {
        const meu = i === n - 1;
        const forca = (meu ? 0.6 + 0.4 * escolhe : 0.6 - 0.36 * escolhe) * alfa;
        const alcance = Math.min(w * 0.5, h * 0.29) * abre * (meu ? 1 + 0.45 * escolhe : 1 - 0.12 * escolhe) * (1 + 0.03 * Math.sin(s * 1.7 + i));
        const larg = meu ? 0.11 + 0.1 * escolhe : 0.11;
        c!.save();
        c!.rotate(((i - (n - 1)) * 2 * Math.PI) / 7 + 0.5 * (1 - abre));
        for (const [l, op] of [[2.1, 0.1], [1.8, 0.12], [1.5, 0.14], [1.2, 0.17], [0.9, 0.2], [0.6, 0.26], [0.35, 0.36], [0.14, 0.6]] as const) {
          const g = c!.createLinearGradient(0, 0, 0, -Math.max(1, alcance));
          g.addColorStop(0, `rgb(255 250 240 / ${forca * op})`);
          g.addColorStop(0.18, `rgb(${COR_RAIO[i]} / ${forca * op})`);
          g.addColorStop(1, `rgb(${COR_RAIO[i]} / 0)`);
          c!.fillStyle = g;
          c!.beginPath();
          c!.moveTo(0, 0);
          c!.lineTo(-alcance * Math.tan(larg * l), -alcance);
          c!.lineTo(alcance * Math.tan(larg * l), -alcance);
          c!.fill();
        }
        c!.restore();
      }
      c!.restore();
      brilho(c!, p, 80 * nasce, COR_RAIO[n - 1]!, 0.6 * alfa);
      brilho(c!, p, 34 * nasce, "255 252 244", alfa);
    }
    /** Sete estrelas num caminho que sobe: a luz anda até o capítulo em que a pessoa está. */
    function caminho(n: number, tc: number, alfa: number) {
      const [lx, ly] = [Math.min(w * 0.76, 460), h * 0.34];
      const [x0, y0] = [w / 2 - lx / 2, h * 0.49];
      const em = (k: number): [number, number] => [x0 + lx * k, y0 - ly * (0.72 * k + 0.13 * Math.sin(k * Math.PI * 2.1))];
      const anda = (suave(vez(tc, ...TEMPO.anda)) * (n - 1)) / 6;
      const surge = suave(vez(tc, 1.2, 0.9)) * alfa;
      const curva = (ate: number, larg: number, cor: string) => {
        c!.beginPath();
        for (let j = 0; j <= 60; j++) c!.lineTo(...em((j / 60) * ate));
        c!.lineWidth = larg;
        c!.strokeStyle = cor;
        c!.stroke();
      };
      c!.setLineDash([1.5, 7]);
      curva(1, 2, `rgb(${LILAS} / ${0.85 * surge})`);
      c!.setLineDash([]);
      if (anda > 0) {
        curva(anda, 8, `rgb(255 190 90 / ${0.16 * alfa})`);
        curva(anda, 1.8, `rgb(255 220 150 / ${0.95 * alfa})`);
      }
      const chegou = vez(tc, TEMPO.chega, 0.8);
      for (let i = 0; i < 7; i++) {
        const p = em(i / 6);
        const passada = anda >= i / 6 - 0.001 && tc > 2;
        brilho(c!, p, passada ? 22 : 17, passada ? "255 214 140" : LILAS, 0.95 * surge);
        if (i === n - 1 && chegou > 0) {
          brilho(c!, p, (70 + 5 * Math.sin(s * 2)) * suave(chegou), "255 176 88", 0.85 * alfa);
          onda(p, tc - TEMPO.chega, alfa, "255 226 170");
          glifo("☥", p[0], p[1] - 40, 36, chegou * alfa);
        }
      }
      if (tc > 2 && chegou === 0) brilho(c!, em(anda), 26, "255 246 220", alfa);
    }
    /** O Selo inteiro, escrito no próprio céu: o anel das doze constelações e, ligadas entre si, as marcas da pessoa. */
    function desenharSelo(tc: number) {
      anel.forEach((ts, i) => riscar(ts, vez(tc, TEMPO.anel.de + i * TEMPO.anel.passo, TEMPO.anel.dura), 0.62));
      const pts = marcas.map((x) => tela(x.v));
      const liga = suave(vez(tc, ...TEMPO.liga)) * pts.length;
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length];
        const f = limitar(liga - i);
        if (!a || !b || f === 0) return;
        for (const [larg, op] of [[7, 0.16], [1.6, 0.95]] as const) {
          c!.beginPath();
          c!.moveTo(...a);
          c!.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
          c!.lineWidth = larg;
          c!.strokeStyle = `rgb(255 214 140 / ${op})`;
          c!.stroke();
        }
      });
      const postos: [number, number][] = [];
      marcas.forEach((x, i) => {
        const p = pts[i];
        const k = suave(vez(tc, TEMPO.marca.de + i * TEMPO.marca.passo, 0.7));
        if (!p || k === 0) return;
        brilho(c!, p, 32 * k, "255 184 96", 0.95);
        const r = Math.hypot(p[0] - w / 2, p[1] - h / 2) || 1;
        // O símbolo fica para dentro do anel; dois no mesmo signo não se cobrem.
        let q: [number, number] = [0, 0];
        for (let dist = 30; dist < 140; dist += 26) {
          q = [p[0] - ((p[0] - w / 2) / r) * dist, p[1] - ((p[1] - h / 2) / r) * dist];
          if (postos.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 24)) break;
        }
        postos.push(q);
        glifo(x.glifo, q[0], q[1], 30, k);
      });
      // O céu de hoje passa por fora do anel, em prata: não se confunde com o ouro da pessoa.
      const porFora: [number, number][] = [];
      deHoje.forEach((x, i) => {
        const p = tela(x.v);
        const k = suave(vez(tc, 2.2 + i * 0.16, 0.8));
        if (!p || k === 0) return;
        const r = Math.hypot(p[0] - w / 2, p[1] - h / 2) || 1;
        const [ux, uy] = [(p[0] - w / 2) / r, (p[1] - h / 2) / r];
        let q: [number, number] = [0, 0];
        for (let dist = 34; dist < 150; dist += 23) {
          q = [p[0] + ux * dist, p[1] + uy * dist];
          if (porFora.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 25)) break;
        }
        q = [Math.max(16, Math.min(w - 16, q[0])), q[1]];
        porFora.push(q);
        brilho(c!, q, 26 * k, "196 170 255", 0.7);
        glifo(x.glifo, q[0], q[1], 23, k, "#f0e8ff", "rgb(160 110 255 / .95)");
      });
      const fecha = vez(tc, TEMPO.fecha, 1);
      if (fecha > 0) {
        brilho(c!, [w / 2, h / 2], Math.min(w, h) * 0.5 * suave(fecha), "180 110 255", 0.5);
        onda([w / 2, h / 2], tc - TEMPO.fecha, 1, "255 226 170", Math.min(w, h) * 0.6);
      }
    }
    function onda(p: [number, number], tc: number, alfa: number, cor: string, max = 130) {
      const k = tc / 1.8;
      if (k <= 0 || k >= 1) return;
      c!.beginPath();
      c!.arc(...p, max * (1 - (1 - k) ** 3), 0, Math.PI * 2);
      c!.lineWidth = 1.4;
      c!.strokeStyle = `rgb(${cor} / ${0.7 * (1 - k) * alfa})`;
      c!.stroke();
    }
    function glifo(g: string, x: number, y: number, tam: number, alfa: number, cor = "#fff0cf", luz = "rgb(255 170 70 / .9)") {
      c!.save();
      c!.globalAlpha = limitar(alfa);
      c!.font = `${tam}px "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "Noto Sans Symbols", serif`;
      c!.textAlign = "center";
      c!.textBaseline = "middle";
      c!.shadowColor = luz;
      c!.shadowBlur = 16;
      c!.fillStyle = cor;
      c!.fillText(`${g}\uFE0E`, x, y);
      c!.restore();
    }

    if (!pousou && t >= (cena === "selo" ? final : POUSO)) {
      pousou = true;
      if (cena === "selo") aoFim();
      else aoPousar(atual);
    }
    quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
  return {
    ir(i: number) {
      if (i === atual || !cenas[i]) return;
      anterior = atual;
      tAnterior = t;
      atual = i;
      t = 0;
      pousou = false;
    },
    parar() {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", medir);
    },
  };
}
export type Voo = ReturnType<typeof iniciarViagem>;
