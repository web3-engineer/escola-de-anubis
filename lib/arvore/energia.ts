import { caminhoAceso, CAMINHOS, sefira, type Caminho } from "./arvore";

/** A energia da Árvore: faíscas que correm pelos caminhos acesos, o cometa que vai de uma esfera a outra e a câmera. */

export type Faisca = { caminho: Caminho; /** 0 na ponta `de` (alta), 1 na ponta `para` (baixa) */ t: number; ritmo: number; onda: number; meu: boolean };
export type Camera = { x: number; y: number; z: number };

const LARGURA = 300;
const ALTURA = 660; // com folga: as bordas da cena se apagam
const MEIO = { x: 150, y: 292 };

/** Quanto demora (s) entre uma esfera e a próxima ao abrir a página; a subida inteira nunca passa de 3,6 s. */
export const passoDaSubida = (quantas: number) => Math.min(0.6, 3.6 / Math.max(1, quantas));

/** Enquadramento: a Árvore inteira ou uma esfera de perto. */
export function enquadrar(largura: number, altura: number, foco: number | null): Camera {
  if (foco === null) return { ...MEIO, z: Math.min(largura / LARGURA, altura / ALTURA) };
  const s = sefira(foco);
  return { x: s.x, y: s.y + 8, z: Math.min(largura / 170, altura / 200) };
}

/** Os caminhos da pessoa levam mais faíscas. */
export function semearFaiscas(acesas: readonly number[], meus: readonly number[], sorteio: () => number = Math.random): Faisca[] {
  return CAMINHOS.filter((c) => caminhoAceso(c, acesas)).flatMap((caminho) => {
    const meu = meus.includes(caminho.n);
    const n = meu ? 6 : 3;
    return Array.from({ length: n }, (_, i) => ({ caminho, meu, t: (i + sorteio() * 0.7) / n, ritmo: 0.13 + sorteio() * 0.11, onda: sorteio() * Math.PI * 2 }));
  });
}

/** Sem foco, a energia sobe do Reino à Coroa; com foco, corre para a esfera escolhida, mais depressa. */
export const sentido = (c: Caminho, foco: number | null): 1 | -1 => (foco === c.para ? 1 : -1);
export const tocaFoco = (c: Caminho, foco: number | null) => foco === c.de || foco === c.para;

export function moverFaisca(f: Faisca, dt: number, foco: number | null): void {
  f.t += dt * f.ritmo * sentido(f.caminho, foco) * (tocaFoco(f.caminho, foco) ? 2 : 1);
  if (f.t > 1) f.t -= 1;
  else if (f.t < 0) f.t += 1;
}

/** Onde a faísca está: sobre o traço, com uma ondulação leve que some nas pontas. */
export function lugar(f: Faisca, t = f.t): { x: number; y: number; brilho: number } {
  const a = sefira(f.caminho.de);
  const b = sefira(f.caminho.para);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const comp = Math.hypot(dx, dy);
  const envelope = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const desvio = Math.sin(t * 9 + f.onda) * 3 * envelope;
  return { x: a.x + dx * t - (dy / comp) * desvio, y: a.y + dy * t + (dx / comp) * desvio, brilho: envelope };
}

type Cometa = { de: { x: number; y: number }; para: { x: number; y: number }; t: number; dura: number };
type Poeira = { x: number; y: number; sobe: number; fase: number };

const suave = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Mancha de luz pronta: desenhar imagem é bem mais leve que um gradiente por faísca. */
function mancha(cor: string): HTMLCanvasElement {
  const m = document.createElement("canvas");
  m.width = m.height = 64;
  const c = m.getContext("2d")!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, cor);
  g.addColorStop(0.18, cor);
  g.addColorStop(0.4, `color-mix(in srgb, ${cor} 32%, transparent)`);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return m;
}

/** Desenha e move tudo o que é luz. As esferas, letras e traços ficam no SVG, que segue a mesma câmera. */
export class Energia {
  private faiscas: Faisca[];
  private cometas: Cometa[] = [];
  private poeira: Poeira[] = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), sobe: 0.006 + Math.random() * 0.014, fase: Math.random() * 6.3 }));
  private idade = 0;
  private luz!: HTMLCanvasElement;
  private claro = false;

  constructor(private acesas: readonly number[], meus: readonly number[]) {
    this.faiscas = semearFaiscas(acesas, meus);
    this.lerTema();
  }

  /** No claro, o ouro do texto viraria fumaça: a luz ali é âmbar. */
  lerTema() {
    this.claro = document.documentElement.dataset.tema === "claro";
    this.luz = mancha(this.claro ? "#dd9a1c" : getComputedStyle(document.documentElement).getPropertyValue("--color-ouro").trim());
  }

  /** Um cometa de uma esfera a outra; sem origem, vem de baixo da Árvore. */
  lancar(de: number | null, para: number, dura = 1.1) {
    const p = sefira(para);
    this.cometas.push({ de: de === null ? { x: p.x, y: p.y + 110 } : sefira(de), para: p, t: 0, dura });
  }

  quadro(c: CanvasRenderingContext2D, w: number, h: number, dt: number, cam: Camera, foco: number | null) {
    this.idade += dt;
    const passo = passoDaSubida(this.acesas.length);
    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = this.claro ? "source-over" : "lighter";
    const ponto = (x: number, y: number, raio: number, alfa: number) => {
      if (alfa <= 0.01) return;
      const X = (x - cam.x) * cam.z + w / 2;
      const Y = (y - cam.y) * cam.z + h / 2;
      const R = raio * cam.z;
      if (X < -R || Y < -R || X > w + R || Y > h + R) return;
      c.globalAlpha = Math.min(1, alfa);
      c.drawImage(this.luz, X - R, Y - R, R * 2, R * 2);
    };

    for (const p of this.poeira) {
      p.y -= p.sobe * dt;
      if (p.y < 0) p.y += 1;
      c.globalAlpha = 0.1 + 0.12 * Math.sin(this.idade * 0.9 + p.fase);
      if (c.globalAlpha > 0) c.drawImage(this.luz, p.x * w + Math.sin(this.idade * 0.3 + p.fase) * 8, p.y * h, 5, 5);
    }

    // Cada esfera acesa respira; a escolhida, mais.
    for (const n of this.acesas) {
      const s = sefira(n);
      const nasceu = this.idade - this.acesas.indexOf(n) * passo;
      if (nasceu < 0) continue;
      const clarao = Math.max(0, 1 - nasceu / 1.1);
      const respira = 0.5 + 0.5 * Math.sin(this.idade * 1.5 + n);
      ponto(s.x, s.y, 44 + clarao * 40 + (n === foco ? 14 + respira * 10 : 0), (this.claro ? 0.2 : 0.14) + clarao * 0.55 + (n === foco ? 0.16 + respira * 0.1 : respira * 0.05));
    }

    for (const f of this.faiscas) {
      moverFaisca(f, dt, foco);
      // O caminho só corre depois que as duas pontas acenderam.
      const pronta = Math.max(this.acesas.indexOf(f.caminho.de), this.acesas.indexOf(f.caminho.para)) * passo + 0.7;
      const entrada = Math.min(1, Math.max(0, this.idade - pronta));
      if (entrada === 0) continue;
      const forte = (f.meu ? 1 : 0.7) * (foco !== null && !tocaFoco(f.caminho, foco) ? 0.55 : 1) * entrada;
      const volta = -sentido(f.caminho, foco) * 0.022;
      for (let i = 0; i < 6; i++) {
        const l = lugar(f, f.t + volta * i);
        ponto(l.x, l.y, (f.meu ? 7.5 : 5) * (1 - i * 0.12), l.brilho * forte * (1 - i / 6));
      }
    }

    for (const m of this.cometas) {
      m.t += dt / m.dura;
      for (let i = 0; i < 16; i++) {
        const t = m.t - i * 0.028;
        if (t < 0 || t > 1) continue;
        const k = suave(t);
        const arco = Math.sin(Math.PI * k) * 7;
        ponto(m.de.x + (m.para.x - m.de.x) * k + arco, m.de.y + (m.para.y - m.de.y) * k, 11 - i * 0.55, (1 - i / 16) * 0.9);
      }
    }
    this.cometas = this.cometas.filter((m) => m.t < 1.5);
    c.globalAlpha = 1;
  }
}
