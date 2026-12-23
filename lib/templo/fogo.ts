/** O nome que arde: as letras viram uma máscara e a chama nasce delas, sobe e se desfaz. Medidas em "em" (o tamanho da letra). */
export const FOLGA = { lado: 0.55, cima: 0.95, baixo: 0.3 };

const V = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const F = `precision highp float;
varying vec2 v; uniform sampler2D uTex; uniform vec2 uCaixa; uniform float uT, uClaro;
float hash(vec3 p){ p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .5 * ruido(p) + .3 * ruido(p * 2.1 + 3.1) + .2 * ruido(p * 4.3 + 7.7); }
float letra(vec2 p){ return texture2D(uTex, p / uCaixa).a; }
void main(){
  vec2 p = v * uCaixa;
  float larga = ruido(vec3(p.x * 2.6, p.y * 2.0 - uT * 1.15, uT * .3)) - .5;
  float fina = ruido(vec3(p.x * 8., p.y * 5. - uT * 2.3, uT * .5)) - .5;
  // Cada ponto começa a subida num lugar um pouco diferente: a soma fica lisa, sem degraus.
  float solto = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float chama = 0.;
  for (int i = 0; i < 26; i++) {
    float h = (float(i) + solto) / 26.;
    chama += letra(p - vec2((larga * .62 + fina * .17) * h, h * .74)) * pow(1. - h, 1.35);
  }
  chama /= 6.4;
  chama *= smoothstep(.24, .66, fbm(vec3(p.x * 3.6 + larga * .8, p.y * 2.1 - uT * 1.5, uT * .35)));
  float corpo = letra(p);
  float veio = smoothstep(.42, .78, fbm(vec3(p.x * 3.2, p.y * 3.4 - uT * .55, uT * .22)));
  float forca = smoothstep(.02, .62, chama);
  vec3 fogo = mix(mix(vec3(.62, .07, .01), vec3(.93, .30, .02), uClaro), mix(vec3(1., .36, .05), vec3(1., .47, .04), uClaro), smoothstep(.02, .34, chama));
  fogo = mix(fogo, vec3(1., .80, .34), smoothstep(.34, .92, chama));
  vec3 ouro = mix(mix(vec3(.95, .74, .36), vec3(1., .95, .76), veio), mix(vec3(.40, .15, .03), vec3(.80, .30, .04), veio), uClaro);
  float faisca = 0.;
  for (int i = 0; i < 9; i++) {
    float k = float(i), vida = fract(uT * (.16 + .07 * hash(vec3(k, 1., 3.))) + hash(vec3(k, 5., 2.)));
    vec2 c = vec2(uCaixa.x * (.14 + .72 * hash(vec3(k, floor(uT * .16 + k), 9.))) + .10 * sin(vida * 9. + k), .55 + vida * (uCaixa.y - .62));
    faisca += smoothstep(.030 * (1. - .6 * vida), 0., length(p - c)) * sin(vida * 3.1416);
  }
  float halo = forca * mix(.92, .80, uClaro);
  vec3 cor = fogo * halo; float a = halo;
  cor = mix(cor, ouro, corpo); a = max(a, corpo);
  float f = clamp(faisca, 0., 1.) * (1. - corpo);
  cor += vec3(1., .62, .22) * f; a = max(a, f);
  // A chama se apaga antes da borda da tela dela.
  float borda = smoothstep(0., .18, min(p.x, uCaixa.x - p.x)) * smoothstep(uCaixa.y, uCaixa.y - .22, p.y);
  gl_FragColor = vec4(cor, a) * max(borda, corpo);
}`;

export type Fogo = { quadro: (t: number, claro: boolean) => void; fim: () => void };

/** Prepara a chama para o texto de `alvo` (a letra dele define tamanho e fonte). null sem WebGL: o nome fica dourado e parado. */
export function acender(tela: HTMLCanvasElement, alvo: HTMLElement): Fogo | null {
  const gl = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  const mascara = document.createElement("canvas");
  const ctx = mascara.getContext("2d");
  if (!gl || !ctx) return null;
  const estilo = getComputedStyle(alvo);
  const em = parseFloat(estilo.fontSize);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const caixa = [alvo.offsetWidth / em + 2 * FOLGA.lado, alvo.offsetHeight / em + FOLGA.cima + FOLGA.baixo] as const;
  tela.width = mascara.width = Math.round(caixa[0] * em * dpr);
  tela.height = mascara.height = Math.round(caixa[1] * em * dpr);

  ctx.scale(dpr, dpr);
  ctx.font = `${estilo.fontWeight} ${em}px ${estilo.fontFamily}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  const m = ctx.measureText(alvo.textContent ?? "");
  const [sobe, desce] = [m.fontBoundingBoxAscent ?? em * 0.95, m.fontBoundingBoxDescent ?? em * 0.35];
  ctx.fillText(alvo.textContent ?? "", (caixa[0] * em) / 2, FOLGA.cima * em + (alvo.offsetHeight - sobe - desce) / 2 + sobe);

  const prog = gl.createProgram()!;
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mascara);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uT, uClaro] = [u("uT"), u("uClaro")];
  gl.uniform2f(u("uCaixa"), caixa[0], caixa[1]);
  gl.viewport(0, 0, tela.width, tela.height);
  return {
    quadro(t, claro) {
      gl.uniform1f(uT, t);
      gl.uniform1f(uClaro, claro ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    fim: () => gl.deleteProgram(prog),
  };
}
