import type { Estrela } from "./momento";
import type { M3 } from "./projecao";

/**
 * O fundo do céu em WebGL: a Via Láctea como nebulosa roxa (o ruído e a paleta vêm da CenaCosmica do Zaeon) presa ao plano
 * verdadeiro da galáxia, e as estrelas do catálogo, com o risco de luz enquanto o céu gira.
 */
const TELA = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }`;

const RUIDO = `float hash(vec3 p){ p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.02 + 1.7; a *= .55; } return s; }
float crista(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * (1. - abs(2. * ruido(p) - 1.)); p *= 2.2; a *= .6; } return s; }`;

const NEBULOSA = `precision highp float;
varying vec2 v; uniform vec2 uMeia; uniform mat3 uOlhar; uniform vec3 uZenite; uniform float uGiro, uT, uLuz, uChao, uAurora; uniform vec4 uTom;
${RUIDO}
vec3 paleta(float t){ vec3 c = mix(vec3(.20,.06,.42), vec3(.55,.18,.95), smoothstep(0., .55, t)); c = mix(c, vec3(.86,.38,.92), smoothstep(.5, .8, t)); return mix(c, vec3(.62,.80,1.), smoothstep(.78, 1.1, t)); }
void main(){
  vec2 q2 = v * uMeia; float r2 = dot(q2, q2);
  vec3 d = vec3(2. * q2, 1. - r2) / (1. + r2);
  vec3 e = d * uOlhar; float s = sin(-uGiro), c = cos(-uGiro);
  e = vec3(e.x*c - e.y*s, e.x*s + e.y*c, e.z);
  vec3 g = vec3(dot(vec3(-.05487556,-.87343709,-.48383502), e), dot(vec3(.49410943,-.44482963,.74698224), e), dot(vec3(-.86766615,-.19807637,.45598378), e));
  float lat = asin(clamp(g.z, -1., 1.)), centro = .5 + .5 * g.x, alt = asin(clamp(dot(d, uZenite), -1., 1.));
  vec3 t = vec3(0., uT * .012, uT * .008);
  vec3 q = vec3(fbm(g * 2.2 + t), fbm(g * 2.2 + 5.2 - t), fbm(g * 2.2 + 9.1));
  float neb = fbm(g * 3.4 + 2.6 * (q - .5) + t);
  float larga = .20 + .10 * centro;
  float faixa = exp(-pow(lat + .20 * (q.x - .5), 2.) / (2. * larga * larga));
  float miolo = exp(-pow(lat + .10 * (q.y - .5), 2.) / (2. * .075 * .075)) * (.35 + .65 * centro);
  float poeira = smoothstep(.50, .86, crista(g * 2.7 + 1.4 * q)) * miolo;
  float nuvem = smoothstep(.26, .78, neb);
  vec3 cor = mix(vec3(.018,.010,.050), vec3(.050,.022,.125), smoothstep(-.1, 1.2, alt));
  cor += paleta(neb * .75 + .25 * faixa) * nuvem * faixa * (.50 + .55 * centro);
  cor += vec3(1., .80, .92) * miolo * nuvem * .42;
  cor += vec3(.95,.22,.62) * smoothstep(.60, .82, fbm(g * 6.5 + q * 2.)) * faixa * .38;
  cor += paleta(q.y) * smoothstep(.42, .80, q.z) * .16;
  cor *= 1. - .78 * poeira;
  cor += uTom.rgb * uTom.a * (.10 + nuvem * (.25 + .75 * faixa)) * exp(-r2 * 2.2);
  cor += vec3(.36,.11,.58) * exp(-max(alt, 0.) * 4.2) * .55 * uChao;
  cor += (vec3(1.,.62,.26) * exp(-abs(alt) * 26.) * 1.5 + vec3(1.,.40,.20) * exp(-abs(alt) * 9.) * .8 + vec3(.80,.22,.46) * exp(-max(alt, 0.) * 4.) * .5) * exp(-d.x * d.x * 7.) * uAurora;
  cor = mix(vec3(.012,.006,.028), cor, mix(1., smoothstep(mix(-.10, -.012, uAurora), .02 - .014 * uAurora, alt + .02 * (1. - uAurora) * (ruido(g * 9.) - .5)), uChao));
  cor *= .84 * uLuz; cor = cor / (1. + .35 * cor);
  cor += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(cor, 1.);
}`;

const COPIA = `precision mediump float; varying vec2 v; uniform sampler2D uTex; void main(){ gl_FragColor = texture2D(uTex, v * .5 + .5); }`;

const ESTRELA_V = `attribute vec3 aV; attribute vec4 aD; uniform mat3 uOlhar, uAntes; uniform vec3 uZenite; uniform vec2 uMeia; uniform float uGiro, uRastro, uT, uLuz, uDpr, uChao;
varying vec4 vCor; varying float vForte;
void main(){
  float a = uGiro + aD.w * uRastro, s = sin(a), c = cos(a);
  vec3 e = vec3(aV.x*c - aV.y*s, aV.x*s + aV.y*c, aV.z);
  vec3 d = normalize(mix(uOlhar * e, uAntes * e, aD.w));
  float mag = aD.x, forca = pow(10., -.22 * (mag + 1.46));
  float alt = dot(d, uZenite);
  gl_Position = d.z < -.86 ? vec4(2., 2., 2., 1.) : vec4(d.xy / (1. + d.z) / uMeia, 0., 1.);
  float perto = min(1., .95 / uMeia.y); // de longe, as estrelas encolhem em vez de se amontoar
  gl_PointSize = uDpr * (2.7 + 44. * forca) * mix(.55, 1., perto);
  float cintila = 1. - .28 * smoothstep(5., 0., mag) * (.5 + .5 * sin(uT * (2.2 + 2.5 * fract(aD.z * 7.)) + aD.z * 40.));
  vec3 cor = aD.y < .3 ? mix(vec3(.66,.76,1.), vec3(1.), clamp((aD.y + .3) / .6, 0., 1.)) : mix(vec3(1.), vec3(1.,.74,.50), clamp((aD.y - .3) / 1.3, 0., 1.));
  vCor = vec4(cor, uLuz * mix(1., smoothstep(-.01, .10, alt), uChao) * cintila * clamp(.50 + 1.6 * forca, 0., 1.) * mix(clamp(forca * 2.4 - .12, 0., 1.), 1., perto * perto) * (1. - aD.w));
  vForte = smoothstep(.16, .60, forca);
}`;
const ESTRELA_F = `precision mediump float; varying vec4 vCor; varying float vForte; uniform float uRisco;
void main(){
  if (uRisco > .5) { gl_FragColor = vec4(vCor.rgb * vCor.a * .75, 0.); return; }
  vec2 p = gl_PointCoord * 2. - 1.; float r = length(p);
  float miolo = smoothstep(mix(.85, .26, vForte), 0., r), halo = pow(max(0., 1. - r), 3.) * .5;
  float raio = vForte * (max(0., 1. - abs(p.x) * 16.) * pow(max(0., 1. - abs(p.y)), 2.) + max(0., 1. - abs(p.y) * 16.) * pow(max(0., 1. - abs(p.x)), 2.)) * .55;
  vec3 cor = mix(vCor.rgb, vec3(1.), miolo * .7) * miolo + mix(vCor.rgb, vec3(.72,.50,1.), .45) * (halo + raio);
  gl_FragColor = vec4(cor * vCor.a, 0.);
}`;

/** O Sol e a Lua de perto, num quadrado de quatro raios em volta do centro. */
const ASTRO_V = `attribute vec2 p; varying vec2 v; uniform vec2 uCentro, uRaio; void main(){ v = p * 4.; gl_Position = vec4(uCentro + p * 4. * uRaio, 0., 1.); }`;
const ASTRO_F = `precision highp float; varying vec2 v; uniform float uT, uAlfa, uFase, uRumo, uLua;
${RUIDO}
void main(){
  float d = length(v), disco = smoothstep(1.02, .985, d), fora = smoothstep(.96, 1.04, d);
  vec3 n = vec3(v, sqrt(max(0., 1. - d * d))); vec3 cor; vec3 luz;
  if (uLua < .5) {
    float s = fbm(n * 3.2 + vec3(uT * .07, 0., uT * .05)), g = fbm(n * 9. - uT * .06);
    cor = mix(vec3(.96,.36,.06), vec3(1.,.86,.48), smoothstep(.30, .72, s)) + vec3(1.,.95,.75) * smoothstep(.52, .8, g) * .5;
    cor *= .55 + .65 * n.z;
    float a = atan(v.y, v.x); vec3 k = vec3(cos(a), sin(a), 0.);
    float linguas = fbm(k * 2.6 + vec3(0., 0., d * .7 - uT * .22)), finas = fbm(k * 9. + vec3(0., 0., d * .5 - uT * .16));
    float cai = exp(-(d - 1.) * 1.55) * smoothstep(4., 1.8, d);
    luz = (vec3(1.,.62,.22) * (.30 + 1.1 * linguas * linguas) + vec3(1.,.38,.40) * finas * .35) * cai;
    luz += vec3(1.,.80,.45) * exp(-(d - 1.) * 9.) * .8;
  } else {
    float mar = smoothstep(.40, .64, fbm(n * 2.1 + 3.7)), grao = fbm(n * 11.), cratera = smoothstep(.80, .97, crista(n * 4.3 + 1.3));
    float s = sin(uFase), c = cos(uFase);
    vec3 sol = vec3(cos(uRumo) * s, sin(uRumo) * s, c);
    float l = smoothstep(-.03, .30, dot(n, sol) + (grao - .5) * .10);
    cor = mix(vec3(.98,.95,.90), vec3(.62,.58,.66), mar * .75) * (.80 + .36 * grao) + cratera * .10;
    cor = cor * l + vec3(.10,.07,.19) * (1. - l) * (.5 + .7 * grao);
    luz = vec3(.66,.52,1.) * exp(-(d - 1.) * 1.7) * smoothstep(4., 1.8, d) * (.20 + .45 * (.5 + .5 * c));
  }
  gl_FragColor = vec4(cor * disco + luz * fora, disco) * uAlfa;
}`;

const SEGMENTOS = 10;
const RISCADAS = 1500;

export type QuadroGl = {
  olhar: M3;
  /** Para onde se olhava um instante atrás: as estrelas riscam de um olhar ao outro. */
  antes?: M3;
  zenite: readonly [number, number, number];
  meia: readonly [number, number];
  giro: number;
  rastro: number;
  t: number;
  luz: number;
  /** 1: há chão e horizonte; 0: só espaço. */
  chao?: number;
  /** O clarão de quem nasce no horizonte. */
  aurora?: number;
  /** Uma cor que banha a nebulosa, e a força dela. */
  tom?: readonly [number, number, number, number];
  /** Centro na tela (-1 a 1) e raio em pixels. `fase` em radianos: 0 é a Lua cheia. */
  astro?: { lua: boolean; x: number; y: number; raio: number; alfa: number; fase: number; rumo: number };
};

/** null quando o aparelho não tem WebGL. `medir` acompanha o tamanho da tela. */
export function criarFundo(canvas: HTMLCanvasElement, estrelas: Estrela[]) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const programa = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, fonte);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`céu: ${gl.getProgramInfoLog(p)}`);
    const u = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (n: string) => (u.has(n) ? u.get(n)! : (u.set(n, gl.getUniformLocation(p, n)), u.get(n)!)) };
  };
  const buffer = (dados: Float32Array) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    return b;
  };
  const nebulosa = programa(TELA, NEBULOSA);
  const copia = programa(TELA, COPIA);
  const astro = programa(ESTRELA_V, ESTRELA_F);
  const perto = programa(ASTRO_V, ASTRO_F);
  const quadrado = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const quatro = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const linha = (e: Estrela, i: number, k: number) => [...e.v, e.mag, e.cor, (i * 0.618) % 1, k];
  const pontos = buffer(new Float32Array(estrelas.flatMap((e, i) => linha(e, i, 0))));
  const riscos = buffer(new Float32Array(estrelas.slice(0, RISCADAS).flatMap((e, i) => Array.from({ length: SEGMENTOS }, (_, k) => [...linha(e, i, k / SEGMENTOS), ...linha(e, i, (k + 1) / SEGMENTOS)]).flat())));
  const nRiscos = Math.min(RISCADAS, estrelas.length) * SEGMENTOS * 2;

  const textura = gl.createTexture();
  const quadro = gl.createFramebuffer();
  let baixa: [number, number] = [1, 1];
  let dpr = 1;
  let alivio = 1;
  const medir = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    // A nebulosa é borrada: metade da resolução não se nota e poupa o celular.
    const k = Math.min(0.6, 620 / Math.max(canvas.clientWidth, canvas.clientHeight)) * alivio;
    baixa = [Math.max(1, Math.round(canvas.clientWidth * k)), Math.max(1, Math.round(canvas.clientHeight * k))];
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, baixa[0], baixa[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k2, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k2, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
  };
  medir();

  const tela = (prog: ReturnType<typeof programa>, forma = quadrado, modo: number = gl.TRIANGLES, n = 3) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, forma);
    const p = gl.getAttribLocation(prog.p, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(modo, 0, n);
  };
  const astros = (b: WebGLBuffer | null, modo: number, n: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const [v, d] = [gl.getAttribLocation(astro.p, "aV"), gl.getAttribLocation(astro.p, "aD")];
    gl.enableVertexAttribArray(v);
    gl.enableVertexAttribArray(d);
    gl.vertexAttribPointer(v, 3, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(d, 4, gl.FLOAT, false, 28, 12);
    gl.drawArrays(modo, 0, n);
  };

  const desenhar = (q: QuadroGl) => {
    const colunas = (m: M3) => [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]];
    const olhar = colunas(q.olhar);
    const comum = (prog: ReturnType<typeof programa>) => {
      gl.useProgram(prog.p);
      gl.uniformMatrix3fv(prog.u("uOlhar"), false, olhar);
      gl.uniform3fv(prog.u("uZenite"), q.zenite);
      gl.uniform2fv(prog.u("uMeia"), q.meia);
      gl.uniform1f(prog.u("uGiro"), q.giro);
      gl.uniform1f(prog.u("uT"), q.t);
      gl.uniform1f(prog.u("uLuz"), q.luz);
      gl.uniform1f(prog.u("uChao"), q.chao ?? 1);
    };
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro);
    gl.viewport(0, 0, ...baixa);
    comum(nebulosa);
    gl.uniform1f(nebulosa.u("uAurora"), q.aurora ?? 0);
    gl.uniform4fv(nebulosa.u("uTom"), q.tom ?? [0, 0, 0, 0]);
    tela(nebulosa);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(copia.p);
    gl.bindTexture(gl.TEXTURE_2D, textura);
    tela(copia);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    comum(astro);
    gl.uniformMatrix3fv(astro.u("uAntes"), false, q.antes ? colunas(q.antes) : olhar);
    gl.uniform1f(astro.u("uDpr"), dpr);
    gl.uniform1f(astro.u("uRastro"), q.rastro);
    if (q.rastro > 0.002 || q.antes) {
      gl.uniform1f(astro.u("uRisco"), 1);
      astros(riscos, gl.LINES, nRiscos);
    }
    gl.uniform1f(astro.u("uRisco"), 0);
    astros(pontos, gl.POINTS, estrelas.length);

    const a = q.astro;
    if (!a || a.alfa <= 0) return;
    gl.disableVertexAttribArray(gl.getAttribLocation(astro.p, "aD"));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(perto.p);
    gl.uniform2f(perto.u("uCentro"), a.x, a.y);
    gl.uniform2f(perto.u("uRaio"), (2 * a.raio) / canvas.clientWidth, (2 * a.raio) / canvas.clientHeight);
    for (const [n, v] of [["uT", q.t], ["uAlfa", a.alfa], ["uFase", a.fase], ["uRumo", a.rumo], ["uLua", a.lua ? 1 : 0]] as const) gl.uniform1f(perto.u(n), v);
    tela(perto, quatro, gl.TRIANGLE_STRIP, 4);
  };
  /** Aparelho fraco: a nebulosa passa a ser calculada em menos pontos. */
  const aliviar = () => {
    if (alivio < 0.3) return;
    alivio *= 0.6;
    medir();
  };
  return { medir, desenhar, aliviar };
}
