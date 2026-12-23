"""Compõe a música de fundo do rito (original, sem amostras de ninguém) e grava public/som/travessia.m4a.
Uso: python3 scripts/compor-musica.py   (precisa de numpy e ffmpeg)
Ré menor, 56 bpm: um bordão grave, acordes que respiram, uma harpa esparsa e uma flauta de sopro nas duas frases.
Começa e termina no silêncio, para repetir sem emenda."""
import subprocess, sys
import numpy as np

SR = 44100
BAR = 4 * 60 / 56
BARS = 26
N = int(SR * (BAR * BARS + 7))
rng = np.random.default_rng(1951)
seco, molhado = np.zeros((2, N)), np.zeros((2, N))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def por(sinal, t, ganho, pan=0.0, reverb=0.5):
    i = int(t * SR); s = sinal[: max(0, N - i)] * ganho
    lados = (np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))
    for c in (0, 1):
        seco[c, i:i + len(s)] += s * lados[c] * (1 - reverb)
        molhado[c, i:i + len(s)] += s * lados[c] * reverb

def pad(m, dur, t, ganho):
    n = int((dur + 4) * SR); x = np.arange(n) / SR
    env = np.clip(x / 2.8, 0, 1) ** 1.5 * np.clip((dur + 4 - x) / 4.2, 0, 1) ** 1.6
    abre = 0.5 + 0.5 * np.sin(2 * np.pi * x / (dur + 4) - np.pi / 2)
    for pan, det in ((-0.7, -0.05), (0.0, 0.0), (0.7, 0.055)):
        f = hz(m + det); s = np.zeros(n); fase = rng.uniform(0, 6.28)
        for h in range(1, 8):
            if f * h > 5000: break
            s += np.sin(2 * np.pi * f * h * x + fase * h) / h ** (2.5 - 0.7 * abre)
        por(s * env, t, ganho, pan, 0.55)

def harpa(m, t, forca, pan):
    x = np.arange(int(4.5 * SR)) / SR; f = hz(m); s = np.zeros_like(x)
    for h in range(1, 10):
        fh = f * h * (1 + 0.00018 * h * h)
        if fh > 9000: break
        s += np.sin(2 * np.pi * fh * x) / h ** 1.55 * np.exp(-x * (0.9 + 0.75 * h + f / 700))
    s *= np.clip(x / 0.006, 0, 1) * np.clip((4.5 - x) / 0.4, 0, 1)
    por(s, t, 0.21 * forca, pan, 0.42)

def flauta(notas, t0):
    """notas: [(midi, tempos)] numa frase só, com ligadura entre elas."""
    seg = 60 / 56; total = sum(d for _, d in notas) * seg + 1.2
    n = int(total * SR); x = np.arange(n) / SR
    alt = np.zeros(n); forca = np.zeros(n); p = 0.0
    for m, d in notas:
        a, b = int(p * SR), min(n, int((p + d * seg) * SR)); alt[a:] = m
        u = np.linspace(0, 1, b - a); forca[a:b] = 0.72 + 0.28 * np.sin(np.pi * u) ** 0.7; p += d * seg
    forca[int(p * SR):] = forca[int(p * SR) - 1]
    k = np.hanning(int(0.13 * SR)); k /= k.sum()
    alt = np.convolve(np.pad(alt, len(k) // 2, mode="edge"), k, "valid")[:n]
    forca = np.convolve(np.pad(forca, len(k) // 2, mode="edge"), k, "valid")[:n]
    vib = 0.16 * np.clip((x - 0.8) / 1.5, 0, 1) * np.sin(2 * np.pi * 4.7 * x + 0.6 * np.sin(2 * np.pi * 0.31 * x))
    fase = 2 * np.pi * np.cumsum(hz(alt + vib)) / SR
    env = forca * np.clip(x / 0.35, 0, 1) * np.clip((total - x) / 1.3, 0, 1) ** 1.4
    sopro = rng.normal(size=n); F = np.fft.rfft(sopro); fr = np.fft.rfftfreq(n, 1 / SR)
    F *= np.exp(-((np.log2(np.maximum(fr, 1) / 1500)) ** 2) / 0.9); sopro = np.fft.irfft(F, n); sopro /= np.abs(sopro).max()
    s = np.sin(fase) + 0.30 * np.sin(2 * fase) + 0.10 * np.sin(3 * fase) + 0.03 * np.sin(4 * fase) + 0.22 * sopro
    por(s * env, t0, 0.115, 0.12, 0.62)

# Acordes (vozes próximas, para um deslizar no outro). Um a cada dois compassos.
Dm9, BbM7, Fa, Gm9, Am7, Csus = [50, 57, 64, 65, 69], [46, 57, 62, 65, 69], [53, 57, 60, 67, 69], [43, 58, 62, 65, 69], [45, 57, 60, 64, 67], [48, 55, 62, 65, 67]
ordem = [Dm9, Dm9, BbM7, Fa, Gm9, Dm9, BbM7, Csus, Dm9, Gm9, BbM7, Am7, Dm9]
for i, ac in enumerate(ordem):
    for j, m in enumerate(ac):
        pad(m, 2 * BAR, i * 2 * BAR, 0.036 if j else 0.05)
x = np.arange(N) / SR
for m, g in ((38, 0.06), (45, 0.03)):
    por(np.sin(2 * np.pi * hz(m) * x) * (0.8 + 0.2 * np.sin(2 * np.pi * x / 13.0)), 0, g, 0, 0.15)

# Harpa: arpejos que sobem e às vezes calam.
for b in range(2, BARS - 2):
    ac = sorted(ordem[b // 2]); notas = [n + 12 for n in ac[1:]] + [ac[2] + 24, ac[3] + 24]
    passos = [(0, 0), (1, 1), (1.5, 2), (2.5, 3), (3, 4)] if b % 2 == 0 else [(0.5, 5), (1.5, 3), (3, 2)]
    for tempo, k in passos:
        if rng.random() < 0.14: continue
        harpa(notas[k % len(notas)], b * BAR + tempo * BAR / 4 + rng.normal(0, 0.014), rng.uniform(0.55, 1), rng.uniform(-0.5, 0.5))
flauta([(69, 3), (72, 1), (74, 4), (72, 1), (69, 1), (67, 2), (69, 4)], 6 * BAR)
flauta([(74, 2), (77, 2), (76, 1), (74, 1), (72, 2), (69, 5)], 10.5 * BAR)
flauta([(69, 2), (70, 1), (69, 1), (67, 2), (65, 2), (64, 2), (62, 6)], 17 * BAR)
for b, m in ((4, 86), (9, 81), (15, 89), (21, 86)):
    harpa(m, b * BAR + 0.02, 0.5, 0.65); harpa(m + 12, b * BAR + 0.05, 0.16, -0.6)

# Uma sala grande e escura.
r = int(4.2 * SR); xr = np.arange(r) / SR
for c in (0, 1):
    ir = rng.normal(size=r) * np.exp(-xr * 1.55) * np.clip(xr / 0.025, 0, 1)
    F = np.fft.rfft(ir); fr = np.fft.rfftfreq(r, 1 / SR); F *= 1 / (1 + (fr / 2600) ** 2) * (fr / (fr + 140)); ir = np.fft.irfft(F, r)
    ir /= np.sqrt((ir ** 2).sum()); m = N + r
    seco[c] += np.fft.irfft(np.fft.rfft(molhado[c], m) * np.fft.rfft(ir, m), m)[:N] * 0.95
mix = seco * np.clip(x / 5, 0, 1) ** 1.5 * np.clip((x[-1] - x) / 9, 0, 1) ** 1.7
mix /= np.abs(mix).max() / 0.7
saida = sys.argv[1] if len(sys.argv) > 1 else "public/som/travessia.m4a"
p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "highpass=f=32,lowpass=f=11000,loudnorm=I=-24:TP=-3:LRA=9", "-ar", str(SR), "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", saida], stdin=subprocess.PIPE)
p.communicate(mix.T.astype(np.float32).tobytes()); sys.exit(p.returncode)
