import { desenharEstrelas, desenharTracos, figurasNoCampo } from "./desenho";
import { criarFundo } from "./gl";
import { ceuDe, estrelas, type Momento } from "./momento";
import { aplicar, camera, escolherOlhar, meiaAltura, multiplicar } from "./projecao";
import { PARADA, quadroDoCeu } from "./roteiro";
import { entre, sonsDoNascimento, type Soar } from "./sons";

type Opcoes = { fundo: HTMLCanvasElement; tracos: HTMLCanvasElement; momento: Momento; fonte: string; /** Mais que 1 apressa a cena. */ ritmo?: number; /** Segundos até ela começar. */ atraso?: number; aoParar: () => void; aoFim: () => void; /** A energia que corre pelas linhas, para quem quiser ouvi-la. */ soar?: Soar };

/** Põe a cena para andar e devolve como pará-la. Depois do fim o céu continua vivo, até a tela mudar. */
export function iniciarCeu({ fundo, tracos, momento, fonte, ritmo = 1, atraso = 0, aoParar, aoFim, soar }: Opcoes) {
  const ceu = ceuDe(momento);
  const todas = estrelas();
  const gl = criarFundo(fundo, todas);
  if (!gl) fundo.style.background = "radial-gradient(120% 45% at 30% 40%, #3b1468, transparent), radial-gradient(90% 40% at 85% 62%, #4a1a6e, transparent), #0a0418";
  const c = tracos.getContext("2d");
  const enquadrar = () => {
    const [w, h] = [tracos.clientWidth, tracos.clientHeight];
    const d = Math.min(window.devicePixelRatio || 1, 2);
    tracos.width = Math.round(w * d);
    tracos.height = Math.round(h * d);
    c?.setTransform(d, 0, 0, d, 0, 0);
    gl?.medir();
    const my = meiaAltura(w / h);
    const mx = (my * w) / h;
    const { az, alt } = escolherOlhar(ceu, todas, w / h);
    const cam = camera(az, alt);
    const olhar = multiplicar(cam, ceu.horizonte);
    return { w, h, mx, my, olhar, zenite: aplicar(cam, [0, 0, 1]), figuras: figurasNoCampo(ceu, todas, olhar, mx, my) };
  };
  let vista = enquadrar();
  const redimensionar = () => {
    vista = enquadrar();
  };
  window.addEventListener("resize", redimensionar);

  const sons = soar ? sonsDoNascimento(vista.figuras.filter((f) => f.principal).map((f) => f.vez)) : [];

  let quadro = 0;
  let anterior: number | undefined;
  let s = -atraso * ritmo;
  let lentos = 0;
  let parou = false;
  let acabou = false;
  const passo = (agora: number) => {
    const passou = (agora - (anterior ?? agora)) / 1000;
    const antes = s;
    s += Math.min(0.1, passou) * (acabou ? 1 : ritmo);
    for (const som of entre(sons, antes, s)) soar!(som);
    lentos = Math.max(0, lentos + (passou > 0.034 ? 1 : -1));
    if (lentos > 12) {
      lentos = 0;
      gl?.aliviar();
    }
    anterior = agora;
    const q = quadroDoCeu(s);
    const meia = [vista.mx / q.aproxima, vista.my / q.aproxima] as const;
    gl?.desenhar({ olhar: vista.olhar, zenite: vista.zenite, meia, giro: q.giro, rastro: q.rastro, t: s, luz: q.luz });
    if (c) {
      const tracos = { ...vista, meia, horizonte: ceu.horizonte, linhas: q.linhas, corpos: q.corpos, fonte };
      c.clearRect(0, 0, vista.w, vista.h);
      if (!gl) desenharEstrelas(c, tracos, todas, q.giro, q.luz);
      desenharTracos(c, tracos, vista.figuras, ceu.corpos);
    }
    if (!parou && s >= PARADA) {
      parou = true;
      aoParar();
    }
    if (!acabou && q.fim) {
      acabou = true;
      aoFim();
    }
    quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
  return () => {
    cancelAnimationFrame(quadro);
    window.removeEventListener("resize", redimensionar);
  };
}
