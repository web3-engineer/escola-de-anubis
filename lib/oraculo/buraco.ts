/**
 * O portal do Oráculo: um buraco negro visto de frente. O anel de luz ocupa o lugar do anel dos signos no medalhão do
 * Templo (raios .83 e .985), depois dele vem a sombra e, dentro dela, a janela para outra dimensão.
 */
const TELA = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }`;

const PORTAL = `precision highp float;
varying vec2 v; uniform float uGas, uFundo, uPensa, uChega, uPx;
float hash(vec3 p){ p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + 1.7; a *= .54; } return s; }

/** A outra dimensão: uma galáxia em espiral que se afunda, com estrelas vindo de encontro a quem olha. q vai de 0 a 1 na borda da janela. */
vec3 dimensao(vec2 v2){
  float q = length(v2), a = atan(v2.y, v2.x);
  float fundo = log(q + .09);
  float g = a + 2.3 * fundo + uFundo * .16;
  vec3 onde = vec3(cos(g) * 1.5, sin(g) * 1.5, fundo * 1.5 + uFundo * .22);
  float n = fbm(onde * 1.25), m = fbm(onde * 2.7 + 4.3 + n * 1.8);
  float braco = .5 + .5 * cos(2. * g + 3.2 * n);
  vec3 cor = mix(vec3(.004,.012,.050), vec3(.012,.060,.170), n);
  cor += vec3(.03,.42,.62) * pow(m, 1.8) * braco * 1.7;
  cor += vec3(.42,.12,.86) * smoothstep(.42, .86, n) * (1.1 - .5 * braco);
  cor += vec3(.95,.30,.62) * smoothstep(.56, .84, m) * smoothstep(.95, .25, q) * .55;
  cor += vec3(.75,.92,1.) * exp(-q * 5.2) * (.55 + .5 * uPensa);
  for (int k = 0; k < 4; k++) {
    float z = fract(uFundo * .11 + float(k) * .25);
    vec2 c = v2 * mix(15., 2.6, z) + float(k) * 17.3, i = floor(c), f = fract(c) - .5;
    float h = hash(vec3(i, float(k)));
    vec2 o = (vec2(hash(vec3(i, 3.1)), hash(vec3(i, 7.7))) - .5) * .6;
    float d = length(f - o), t = mix(.05, .085, z);
    cor += mix(vec3(.70,.88,1.), vec3(1.,.90,.80), hash(vec3(i, 1.3))) * step(.80, h) * smoothstep(t, 0., d) * sin(3.14159 * z) * 1.5;
  }
  return cor;
}

void main(){
  float r = length(v), a = atan(v.y, v.x);
  float volta = fract((1.5707963 - a) / 6.2831853);
  float tracado = smoothstep(uChega * 1.12, uChega * 1.12 - .12, volta);
  float abre = 1. - pow(1. - clamp(uChega * 1.5 - .5, 0., 1.), 3.);
  float janela = (.705 + .035 * uPensa) * abre;

  vec3 cor = vec3(.006,.004,.016);
  float q = r / max(janela, .001);
  if (q < 1.) {
    // A borda da janela entorta a luz: o que está atrás dela se estica em arco.
    vec2 torta = v / max(janela, .001) * (1. - .38 * pow(q, 7.));
    cor = dimensao(torta) * (1. - .82 * smoothstep(.72, 1., q));
  }
  // O anel de fótons, na beira da sombra.
  float feixe = abs(r - janela);
  cor += (vec3(.80,.93,1.) * exp(-feixe * 150.) * 1.25 + vec3(.25,.50,1.) * exp(-feixe * 26.) * .34) * abre * (.8 + .5 * uPensa);

  // O disco de gás: filetes esticados pela volta, mais claros do lado que vem na direção de quem olha.
  float giro = a - uGas;
  vec3 dir = vec3(cos(giro), sin(giro), 0.);
  float filete = fbm(vec3(dir.xy * 2.1, r * 23. + uGas * .10)) * .62 + fbm(vec3(dir.xy * 5.5, r * 46. - uGas * .16)) * .46;
  float largo = smoothstep(.775, .880, r) * smoothstep(1.02, .935, r);
  float perto = .60 + .40 * cos(a - 2.5);
  float gas = pow(clamp(filete * 1.45 - .12, 0., 1.2), 1.7) * largo * perto * (1.25 + .75 * uPensa);
  vec3 quente = mix(vec3(.24,.30,1.), vec3(1.,.55,.22), smoothstep(.18, .70, perto * filete * 1.7));
  cor += (mix(quente, vec3(1.,.96,.88), smoothstep(.35, 1.05, gas)) * gas * 1.9) * tracado;
  cor += vec3(.34,.42,1.) * exp(-abs(r - .905) * 13.) * .20 * tracado;
  // As duas linhas do medalhão do Templo, no mesmo lugar.
  cor += vec3(.78,.90,1.) * (smoothstep(uPx * 1.3, 0., abs(r - .985)) * .95 + smoothstep(uPx * 1.3, 0., abs(r - .83)) * .5) * tracado;

  cor = cor / (1. + .28 * cor);
  cor += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(cor, 1.);
}`;

/** `gas` e `fundo` são o quanto o disco já girou e o quanto já se andou para dentro; `pensa` e `chega` vão de 0 a 1. */
export type QuadroDoPortal = { gas: number; fundo: number; pensa: number; chega: number };

/** null quando o aparelho não tem WebGL: fica o fundo pintado em CSS. */
export function criarBuraco(canvas: HTMLCanvasElement) {
  // `preserveDrawingBuffer`: a passagem entre o Templo e o Oráculo tira um retrato do círculo (ver lib/circulo.ts).
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const p = gl.createProgram()!;
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, TELA], [gl.FRAGMENT_SHADER, PORTAL]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error("[oraculo] portal", gl.getProgramInfoLog(p));
    return null;
  }
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lugar = gl.getAttribLocation(p, "p");
  gl.enableVertexAttribArray(lugar);
  gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["uGas", "uFundo", "uPensa", "uChega", "uPx"].map((n) => [n, gl.getUniformLocation(p, n)]));
  return {
    desenhar(q: QuadroDoPortal) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u.uGas!, q.gas);
      gl.uniform1f(u.uFundo!, q.fundo);
      gl.uniform1f(u.uPensa!, q.pensa);
      gl.uniform1f(u.uChega!, q.chega);
      gl.uniform1f(u.uPx!, 2 / Math.max(1, canvas.width) * Math.min(2, window.devicePixelRatio || 1));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** Solta a placa de vídeo na hora: o navegador limita quantas cenas ficam abertas. */
    soltar: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
