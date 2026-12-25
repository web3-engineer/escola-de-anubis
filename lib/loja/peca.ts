import { relevo } from "./relevo";

/**
 * Um produto recortado vira uma peça com corpo: a foto vestida num relevo que ela mesma sugere, com luz que anda conforme gira.
 * De frente a foto aparece igual à enviada; a luz só muda a diferença entre a pose e a frente.
 */
const VERTICES = `#version 300 es
in vec3 aP; in vec3 aN; out vec2 vUv; out vec3 vN, vF; out float vY;
uniform vec2 uMeia, uCentro, uTela; uniform float uLado, uEsc, uZoom, uChao; uniform mat3 uGiro;
void main(){
  vUv = vec2(aP.x / (2. * uMeia.x) + .5, 1. - aP.y / (2. * uMeia.y));
  vF = vec3(aN.xy, aN.z * uLado); vN = uGiro * vF; vY = aP.y;
  vec3 p = uGiro * vec3(aP.x, aP.y, aP.z * uLado);
  p.y = p.y * uChao; // no reflexo, para baixo do chão
  float w = 1. - p.z / 5.2; // de perto é maior
  vec2 q = vec2(p.x, uMeia.y + (p.y - uMeia.y) / w); q.x /= w;
  vec2 px = uCentro + (q - vec2(0., uMeia.y)) * uEsc * uZoom;
  gl_Position = vec4((px / uTela * 2. - 1.) * w, -p.z * .15 * w, w);
}`;
const PIXELS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vN, vF; in float vY; out vec4 cor;
uniform sampler2D uFoto; uniform mat3 uGiro; uniform float uLado, uChao; uniform vec2 uMeia;
float lum(vec2 u){ vec4 c = texture(uFoto, u, 1.); return dot(c.rgb, vec3(.3, .59, .11)); }
void main(){
  vec4 c = texture(uFoto, vUv);
  if (c.a < .02) discard;
  vec2 t = 2. / vec2(textureSize(uFoto, 0));
  vec2 g = vec2(lum(vUv + vec2(t.x, 0.)) - lum(vUv - vec2(t.x, 0.)), lum(vUv - vec2(0., t.y)) - lum(vUv + vec2(0., t.y)));
  vec3 frente = normalize(normalize(vF) - vec3(g * .55, 0.)), n = uGiro * frente;
  vec3 luz = normalize(vec3(-.55, .5, .7)), meio = normalize(luz + vec3(0., 0., 1.));
  float claro = dot(n, luz) - dot(frente, luz);
  float brilho = max(0., pow(max(dot(n, meio), 0.), 24.) - pow(max(dot(frente, meio), 0.), 24.));
  float beira = pow(1. - clamp(normalize(vN).z, 0., 1.), 3.);
  vec3 r = c.rgb * clamp(1. + .6 * claro, .35, 1.5) + vec3(1., .92, .76) * (brilho * .22 + beira * .13) * c.a;
  if (uLado < 0.) r = c.rgb * .42;
  float some = uChao < 0. ? .30 * pow(max(0., 1. - vY / (uMeia.y * .5)), 1.6) : 1.;
  cor = vec4(min(r, vec3(c.a)), c.a) * some;
}`;

export type Pose = { giro: number; tombo: number; zoom: number; x: number; y: number };
/** Onde a peça está na tela, em pixels de CSS: o meio dela, o chão e o tanto que o pé ocupa. */
export type Lugar = { meio: number; chao: number; pe: [number, number]; largura: number; altura: number };
/** A parte do altar que a peça pode ocupar, e a altura do chão. */
const CABE = { largura: 0.8, topo: 0.1, chao: 0.13 };

/** null quando o aparelho não consegue: quem chama mostra a foto parada. */
export function criarPeca(canvas: HTMLCanvasElement, foto: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const p = gl.createProgram()!;
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, PIXELS]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error("peça:", gl.getProgramInfoLog(p));
    return null;
  }
  gl.useProgram(p);
  const u = (n: string) => gl.getUniformLocation(p, n);

  // A silhueta, numa grade pequena.
  const [L, A] = [foto.naturalWidth, foto.naturalHeight];
  const k = 240 / Math.max(L, A);
  const [w, h] = [Math.max(8, Math.round(L * k)), Math.max(8, Math.round(A * k))];
  const mini = document.createElement("canvas");
  mini.width = w;
  mini.height = h;
  const ctx = mini.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(foto, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  const alfa = Uint8Array.from({ length: w * h }, (_, i) => rgba[i * 4 + 3]!);
  const { z, pe } = relevo(alfa, w, h);

  // A maior medida vale 2: o resto acompanha.
  const u1 = 2 / Math.max(w, h);
  const meia: [number, number] = [(w * u1) / 2, (h * u1) / 2];
  const [nx, ny] = [w + 1, h + 1];
  const em = (x: number, y: number) => z[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]!;
  /** No canto entre quatro casas; a borda da imagem fecha em zero, menos no chão. */
  const canto = (x: number, y: number) => (x === 0 || x === w || y === 0 ? 0 : (em(x - 1, y - 1) + em(x, y - 1) + em(x - 1, y) + em(x, y)) / 4);
  const pontos = new Float32Array(nx * ny * 6);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const d = [canto(Math.max(0, x - 1), y) - canto(Math.min(w, x + 1), y), canto(x, Math.min(h, y + 1)) - canto(x, Math.max(0, y - 1)), 2];
    const t = Math.hypot(...d);
    pontos.set([(x * u1) - meia[0], (h - y) * u1, canto(x, y) * u1, d[0]! / t, d[1]! / t, d[2]! / t], (y * nx + x) * 6);
  }
  const faces: number[] = [];
  const cheio = (x: number, y: number) => {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (alfa[Math.min(h - 1, Math.max(0, y + b)) * w + Math.min(w - 1, Math.max(0, x + a))]) return true;
    return false;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cheio(x, y)) {
    const i = y * nx + x;
    faces.push(i, i + nx, i + 1, i + 1, i + nx, i + nx + 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pontos, gl.STATIC_DRAW);
  for (const [nome, de] of [["aP", 0], ["aN", 12]] as const) {
    const a = gl.getAttribLocation(p, nome);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, de);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(faces), gl.STATIC_DRAW);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, foto);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, n, v);
  const fino = gl.getExtension("EXT_texture_filter_anisotropic");
  if (fino) gl.texParameterf(gl.TEXTURE_2D, fino.TEXTURE_MAX_ANISOTROPY_EXT, 4);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform2f(u("uMeia"), ...meia);
  const [uTela, uCentro, uEsc, uZoom, uGiro, uLado, uChao] = ["uTela", "uCentro", "uEsc", "uZoom", "uGiro", "uLado", "uChao"].map(u);
  let [lt, at, dpr, esc, chao] = [1, 1, 1, 1, 0];

  const medir = (): Lugar => {
    lt = canvas.clientWidth || 1;
    at = canvas.clientHeight || 1;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(lt * dpr);
    canvas.height = Math.round(at * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Em tela baixa, o chão sobe para o botão não cobrir o pé do produto.
    chao = Math.max(at * CABE.chao, 84);
    esc = Math.min((lt * CABE.largura) / (2 * meia[0]), (at * (1 - CABE.topo) - chao) / (2 * meia[1]));
    const largura = 2 * meia[0] * esc;
    return { meio: lt / 2, chao: at - chao, largura, altura: 2 * meia[1] * esc, pe: [lt / 2 + (pe[0] - 0.5) * largura, lt / 2 + (pe[1] - 0.5) * largura] };
  };

  /** `x` e `y` da pose em pixels de CSS, para a direita e para baixo. */
  const desenhar = ({ giro, tombo, zoom, x, y }: Pose) => {
    const [s, c, st, ct] = [Math.sin(giro), Math.cos(giro), Math.sin(tombo), Math.cos(tombo)];
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uGiro!, false, [c, st * s, -ct * s, 0, ct, st, s, -st * c, ct * c]);
    gl.uniform2f(uTela!, lt, at);
    gl.uniform2f(uCentro!, lt / 2 + x, chao + meia[1] * esc - y);
    gl.uniform1f(uEsc!, esc);
    gl.uniform1f(uZoom!, zoom);
    for (const face of [-1, 1]) {
      gl.uniform1f(uChao!, face);
      for (const lado of [-1, 1]) {
        gl.uniform1f(uLado!, lado);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_INT, 0);
      }
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
  };
  return { medir, desenhar, soltar: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}
