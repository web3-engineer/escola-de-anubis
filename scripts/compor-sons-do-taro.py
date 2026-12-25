"""Compõe os sons da mesa cósmica (originais, sem amostras de ninguém) e troca os do pacote do jogo em Unity, sem refazer o jogo.
Uso: python3 scripts/compor-sons-do-taro.py entrada.data.br saida.data.br [pasta-para-ouvir]   (precisa de numpy, ffmpeg e node)
Dentro do pacote, os nove sons são arquivos m4a em fila (sharedassets0.resource). Cada um é trocado por outro com a mesma
duração e o mesmo tamanho em bytes, então nada mais no jogo muda de lugar. A saída pede nome novo: o navegador guarda por um ano.
Ré dórico, escuro e baixo: taças tocadas de leve, sopro e um acorde que respira. Nada de arpejo nem de brilho agudo."""
import os, struct, subprocess, sys, tempfile
import numpy as np

SR = 44100
rng = np.random.default_rng(1951)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
seg = lambda n: np.arange(n) / SR
sobe = lambda x, t: np.sin(np.clip(x / t, 0, 1) * np.pi / 2) ** 2

def filtro(s, grave=0.0, agudo=1e9, ordem=2):
    F = np.fft.rfft(s, axis=-1); f = np.fft.rfftfreq(s.shape[-1], 1 / SR)
    ganho = 1 / np.sqrt(1 + (f / agudo) ** (2 * ordem))
    if grave: ganho = ganho / np.sqrt(1 + (grave / np.maximum(f, 1e-3)) ** (2 * ordem))
    return np.fft.irfft(F * ganho, s.shape[-1], axis=-1)

class Som:
    """Uma folha estéreo com um lado seco e um molhado (a sala)."""
    def __init__(self, n): self.n, self.seco, self.sala = n, np.zeros((2, n)), np.zeros((2, n))
    def por(self, s, t=0.0, ganho=1.0, pan=0.0, sala=0.6):
        i = int(t * SR); s = np.atleast_2d(s)[:, : max(0, self.n - i)] * ganho
        lados = np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * (s if len(s) == 2 else np.repeat(s, 2, 0))
        self.seco[:, i:i + s.shape[1]] += lados * (1 - sala); self.sala[:, i:i + s.shape[1]] += lados * sala

def taca(m, dur=6.0, batida=0.6, ataque=0.05):
    """Taça de bronze tocada com feltro: poucos parciais, cada um dobrado a frações de hertz, e o ataque sem estalo."""
    x = seg(int(dur * SR)); s = np.zeros_like(x)
    for r, g, d in ((1, 1, 2.6), (2.71, 0.16, 1.1), (5.1, 0.022, 0.45)):
        for q in (-0.5, 0.5): s += g / 2 * np.sin(2 * np.pi * (hz(m) * r + q * batida * r ** 0.5) * x + rng.uniform(0, 6.28)) * np.exp(-x * 3.2 / (d * dur / 2.6))
    return s * sobe(x, ataque) * sobe(dur - x, dur * 0.25)

def pad(m, dur, entra, sai):
    """Vozes quase puras, levemente desafinadas entre si, uma para cada lado."""
    x = seg(int(dur * SR)); lados = np.zeros((2, len(x)))
    for c in (0, 1):
        for det in (-0.045, 0.0, 0.05):
            f = hz(m + det * (1 if c else -1)); fase = rng.uniform(0, 6.28); onda = 0.10 * np.sin(2 * np.pi * (0.07 + 0.03 * c) * x + fase)
            for h, g in ((1, 1), (2, 0.16), (3, 0.04)): lados[c] += g / 3 * np.sin(2 * np.pi * f * h * x + fase * h + onda)
    return lados * sobe(x, entra) * sobe(dur - x, sai)

def sopro(dur, centro, largura=0.5, entra=1.0, sai=1.5):
    """Ar que passa: ruído numa faixa estreita e grave, sem chiado."""
    n = int(dur * SR); f = np.fft.rfftfreq(n, 1 / SR); x = seg(n)
    forma = np.exp(-((np.log2(np.maximum(f, 1) / centro)) ** 2) / (2 * largura ** 2))
    s = np.stack([np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * forma, n) for _ in (0, 1)])
    return s / np.sqrt((s ** 2).mean()) * 0.25 * sobe(x, entra) * sobe(dur - x, sai)

RE3, LA3, RE4, MI4, FA4, LA4, SI4, RE5, MI5, LA5 = 50, 57, 62, 64, 65, 69, 71, 74, 76, 81

def musica(n):
    s = Som(n); T = n / SR; passo = T / 4
    for i, acorde in enumerate(([RE3, LA3, MI4, LA4], [RE3, LA3, FA4, SI4], [52, 59, RE4, LA4], [RE3, LA3, RE4, MI4])):
        for j, m in enumerate(acorde):
            t = max(0, i * passo - 3.5); s.por(pad(m, min(passo + 7, T - t), 5.5, 6), t, (0.30, 0.34, 0.26, 0.16)[j], (0, -0.3, 0.35, 0.1)[j], 0.65)
    for t, m, g, p in ((7.0, LA4, 0.10, -0.5), (19.5, RE4, 0.13, 0.4), (31.0, MI5, 0.045, -0.2), (38.5, LA3, 0.14, 0.2)): s.por(taca(m, 9, 0.45, 0.12), t, g, p, 0.85)
    for t in (3.0, 16.0, 28.0): s.por(sopro(11, 520, 0.6, 5, 5), t, 0.05, 0, 0.7)
    return s
def toque(n):        # o dedo no baralho e na carta escolhida
    s = Som(n); s.por(taca(RE4, 1.25, 1.1, 0.03), 0, 0.8, -0.1, 0.45); s.por(taca(LA4, 1.1, 0.9, 0.05), 0.02, 0.22, 0.2, 0.6); return s
def misturar(n):     # as cartas que se misturam: seda e ar, sem brilho
    s = Som(n); s.por(pad(LA3, 7.6, 2.6, 3.4), 0, 0.42, 0, 0.7); s.por(pad(MI4, 6.6, 3, 3), 0.6, 0.24, 0, 0.75)
    for i in range(6): s.por(sopro(1.9, 620 + 60 * (i % 3), 0.55, 0.8, 0.95), 0.15 + i * 0.95, 0.42, (-0.5, 0.5)[i % 2], 0.55)
    s.por(taca(RE5, 3.5, 0.7, 0.09), 3.4, 0.10, 0.4, 0.9); return s
def vinda(n):        # a carta que vem ao encontro
    s = Som(n)
    for m, t, g in ((RE3, 0, 0.42), (LA3, 0.3, 0.42), (RE4, 0.9, 0.28), (MI4, 1.5, 0.16)): s.por(pad(m, 5.5 - t, 2.4, 2.2), t, g, 0, 0.6)
    s.por(sopro(4.4, 480, 0.6, 2.2, 2), 0.3, 0.26, 0, 0.6); return s
def subida(n):
    s = Som(n)
    for i, m in enumerate((RE3, LA3, RE4, MI4, LA4)): s.por(pad(m, 8.2 - i * 0.7, 2.2, 3), i * 0.7, (0.42, 0.4, 0.28, 0.2, 0.1)[i], (-1) ** i * 0.3, 0.65)
    s.por(taca(LA4, 4, 0.6, 0.1), 3.2, 0.12, 0, 0.85); return s
def leque(n):        # as cartas se abrem
    s = Som(n); s.por(sopro(3.2, 560, 0.6, 1.1, 1.9), 0, 0.5, -0.2, 0.55); s.por(taca(LA3, 4, 0.7, 0.06), 0.05, 0.5, 0, 0.6); s.por(pad(MI4, 3.9, 1.4, 2.2), 0.1, 0.22, 0.2, 0.7); return s
def passar(n):       # o dedo que passa por cima das cartas
    s = Som(n); s.por(taca(LA4, 0.44, 1.5, 0.025), 0, 0.5, 0, 0.35); return s
def virar(n):
    s = Som(n); s.por(sopro(1.5, 520, 0.6, 0.5, 0.9), 0, 0.5, 0, 0.5); s.por(taca(LA3, 2.3, 0.8, 0.05), 0.1, 0.6, 0, 0.55); return s
def revelar(n):      # a carta se mostra: uma taça grave e o acorde inteiro que se abre
    s = Som(n); s.por(taca(RE4, 6.6, 0.55, 0.05), 0, 0.62, -0.1, 0.6); s.por(taca(LA4, 5.6, 0.5, 0.09), 0.35, 0.18, 0.35, 0.8); s.por(taca(MI5, 4.6, 0.6, 0.12), 0.9, 0.05, -0.35, 0.9)
    for m, g in ((RE3, 0.32), (LA3, 0.34), (MI4, 0.18)): s.por(pad(m, 6.7, 1.8, 3.4), 0.05, g, 0, 0.65)
    return s

# Na ordem em que estão no pacote, com o volume de cada um (LUFS) como soa no celular, que não toca abaixo de uns 300 Hz.
SONS = [("toque", toque, -29), ("musica", musica, -27), ("misturar", misturar, -26), ("vinda", vinda, -26), ("subida", subida, -26), ("leque", leque, -26), ("passar", passar, -36), ("virar", virar, -28), ("revelar", revelar, -24)]

# Uma sala grande e escura, a mesma para todos.
r = int(3.6 * SR); ir = np.stack([rng.normal(size=r) * np.exp(-seg(r) * 1.7) * sobe(seg(r), 0.04) for _ in (0, 1)])
ir = filtro(ir, 150, 1500); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))

def roda(*a, dados=None): return subprocess.run(a, input=dados, capture_output=True, check=True).stdout
def brotli(modo, dados):
    js = {"abre": "z.brotliDecompressSync(e)", "fecha": "z.brotliCompressSync(e,{params:{[z.constants.BROTLI_PARAM_QUALITY]:11,[z.constants.BROTLI_PARAM_LGWIN]:24,[z.constants.BROTLI_PARAM_SIZE_HINT]:e.length}})"}[modo]
    return roda("node", "-e", f"const z=require('zlib'),c=[];process.stdin.on('data',d=>c.push(d)).on('end',()=>{{const e=Buffer.concat(c);process.stdout.write({js})}})", dados=dados)
def volume(arq):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", arq, "-af", "highpass=f=300:p=2,apad=pad_dur=1,ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(e[e.rindex("I:"):].split()[1])

def finalizar(som, alvo, tmp):
    m = som.n + r; x = seg(som.n)
    y = som.seco + np.fft.irfft(np.fft.rfft(som.sala, m) * np.fft.rfft(ir, m), m)[:, : som.n]
    y = filtro(np.pad(y, ((0, 0), (0, SR))), 90, 3200)[:, : som.n]
    y *= sobe(x, 0.012) * sobe(x[-1] - x, min(2.5, x[-1] * 0.3))
    y *= 0.2 / np.abs(y).max(); wav = f"{tmp}/s.wav"
    def grava(): roda("ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", wav, dados=y.T.astype(np.float32).tobytes())
    grava(); y *= 10 ** ((alvo - volume(wav)) / 20); y *= min(1, 0.45 / np.abs(y).max()); grava()
    return wav

def caixas(d, i, fim):
    """Anda pelas caixas do mp4 e devolve onde ele acaba."""
    while i + 8 <= fim:
        t = struct.unpack(">I", d[i:i + 4])[0]
        if t < 8 or i + t > fim or not d[i + 4:i + 8].isalnum(): break
        i += t
    return i

def m4a(wav, quadros, espaco, tmp):
    """AAC com exatamente `quadros` quadros (a duração que o jogo espera), completado até `espaco` bytes."""
    for taxa in (128, 112, 96, 80, 64):
        adts = roda("ffmpeg", "-v", "error", "-i", wav, "-af", "apad=pad_len=4096", "-c:a", "aac", "-b:a", f"{taxa}k", "-f", "adts", "-")
        partes, i = [], 0
        while i < len(adts):
            t = ((adts[i + 3] & 3) << 11) | (adts[i + 4] << 3) | (adts[i + 5] >> 5); partes.append(adts[i:i + t]); i += t
        saida = f"{tmp}/s.m4a"
        roda("ffmpeg", "-y", "-v", "error", "-f", "aac", "-i", "-", "-c", "copy", "-bsf:a", "aac_adtstoasc", "-use_editlist", "0", "-map_metadata", "-1", saida, dados=b"".join(partes[1:quadros + 1]))
        b = open(saida, "rb").read(); falta = espaco - len(b)
        if falta == 0 or falta >= 8: return b + (struct.pack(">I4s", falta, b"free") + bytes(falta - 8) if falta else b"")
    raise SystemExit("o som não coube no lugar do antigo")

entrada, saida = sys.argv[1:3]; ouvir = sys.argv[3] if len(sys.argv) > 3 else None
d = bytearray(brotli("abre", open(entrada, "rb").read())); tamanho = len(d)
i = 16; fim = struct.unpack("<I", d[i:i + 4])[0]; i += 4; arquivos = {}
while i < fim:
    a, t, n = struct.unpack("<III", d[i:i + 12]); arquivos[d[i + 12:i + 12 + n].decode()] = (a, t); i += 12 + n
a, t = arquivos["sharedassets0.resource"]; lugares, p = [], a
while (p := d.find(b"ftyp", p, a + t)) >= 0:
    f = caixas(d, p - 4, a + t); lugares.append((p - 4, f - p + 4)); p = f
assert len(lugares) == len(SONS), lugares
with tempfile.TemporaryDirectory() as tmp:
    for (onde, espaco), (nome, compor, alvo) in zip(lugares, SONS):
        velho = f"{tmp}/velho.m4a"; open(velho, "wb").write(d[onde:onde + espaco])
        quadros = int(roda("ffprobe", "-v", "error", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", velho).decode().strip().strip(","))
        novo = m4a(finalizar(compor(quadros * 1024), alvo, tmp), quadros, espaco, tmp); assert len(novo) == espaco
        d[onde:onde + espaco] = novo; arq = f"{tmp}/novo.m4a"; open(arq, "wb").write(novo)
        print(f"{nome:9} {quadros * 1024 / SR:6.2f} s   {volume(velho):6.1f} → {volume(arq):6.1f} LUFS")
        if ouvir: os.makedirs(ouvir, exist_ok=True); open(f"{ouvir}/{nome}.m4a", "wb").write(novo); open(f"{ouvir}/{nome}-antes.m4a", "wb").write(open(velho, "rb").read())
assert len(d) == tamanho
open(saida, "wb").write(brotli("fecha", bytes(d)))
