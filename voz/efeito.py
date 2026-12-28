"""Os efeitos de voz: "Isis quinta dimensão", um fio de grave atrás da voz e um pouco de sala, e "Anúbis Duat", mais abaixo.

As camadas, os filtros e a medida de volume são do ffmpeg (com rubberband); a sala é uma resposta sintética, sempre a
mesma. Cada fala termina na própria cauda, já em silêncio, e todas saem no mesmo volume: uma emenda não dá salto.

`python efeito.py` confere tudo com um som de teste (a construção da imagem para se algo faltar).
"""
import json
import subprocess
from functools import lru_cache

import numpy as np

TAXA = 48000
SILENCIO = 0.9  # no fim da fala: é onde a sala termina de soar
RT60 = 0.9
ATRASO = 0.010
ATAQUE = 0.012
SALA_DB = -16.0  # a sala, abaixo da voz
ALVO_LUFS = -18.0
PICO_MAX = -1.5

GRAVE = "rubberband=pitch={}:formant=shifted:pitchq=quality"
FILTROS = (
    "[0:a]aresample={taxa},apad=pad_dur={silencio},asplit=3[a][b][c];"
    "[a]highpass=f=80[voz];"
    "[b]{terca},lowpass=f=2600,volume=0.14[meio];"
    "[c]{oitava},lowpass=f=900,volume=0.07[fundo];"
    "[voz][meio][fundo]amix=inputs=3:normalize=0,"
    "bass=g=1:f=160,equalizer=f=3200:t=q:w=1:g=-2,deesser=i=0.3,treble=g=-3:f=7000,"
    "acompressor=threshold=-20dB:ratio=2:attack=20:release=200[s]"
)


# "Anúbis Duat": a voz mais grave, com ela mesma ainda mais funda por baixo, num salão de pedra.
DUAT_CAUDA = 2.6  # no fim da fala: o site sobrepõe esta cauda à fala seguinte (lib/voz/duat.ts)
DUAT_RT60 = 2.4
DUAT_ATRASO = 0.028
DUAT_ATAQUE = 0.012
DUAT_SALA_DB = -8.0
DUAT_PICO = -2.0
DUAT_FILTROS = (
    f"[0:a]aresample={TAXA},apad=pad_dur={DUAT_CAUDA},asplit=2[a][b];"
    f"[a]{GRAVE.format(0.87)},highpass=f=55[a1];"
    f"[b]{GRAVE.format(0.63)},highpass=f=50,lowpass=f=1800,volume=0.45[b1];"
    "[a1][b1]amix=inputs=2:normalize=0,"
    "bass=g=3:f=130,equalizer=f=320:t=q:w=1:g=-2,equalizer=f=2900:t=q:w=1:g=2,deesser=i=0.25,treble=g=-2:f=8000,"
    "acompressor=threshold=-20dB:ratio=2.2:attack=15:release=180[s]"
)


def ffmpeg(som, taxa, canais, *resto):
    """Roda o ffmpeg só por canos, sem tocar no disco. Devolve (saída, registro)."""
    p = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(taxa), "-ac", str(canais), "-i", "pipe:0", *resto],
        input=np.asarray(som, "<f4").tobytes(), capture_output=True, timeout=80,
    )
    registro = p.stderr.decode(errors="replace")
    if p.returncode:
        raise RuntimeError("ffmpeg: " + registro.strip()[-160:])
    return p.stdout, registro


def camadas(som, taxa, grafo=None):
    """A voz, com ela mesma mais grave por trás, já temperada."""
    grafo = grafo or FILTROS.format(taxa=TAXA, silencio=SILENCIO, terca=GRAVE.format(0.7937), oitava=GRAVE.format(0.5))
    saida, _ = ffmpeg(som, taxa, 1, "-filter_complex", grafo, "-map", "[s]", "-ar", str(TAXA), "-ac", "1", "-f", "f32le", "pipe:1")
    return np.frombuffer(saida, "<f4")


@lru_cache(None)
def sala():
    """Resposta de sala em estéreo: ruído que cai 60 dB em RT60, com os agudos morrendo antes."""
    n = int(TAXA * (RT60 + ATRASO))
    t = np.arange(n) / TAXA
    f = np.fft.rfftfreq(n, 1 / TAXA)
    ruido = np.fft.rfft(np.random.default_rng(5).standard_normal((2, n)))
    r = np.zeros((2, n))
    for baixo, alto, rt in ((0, 1000, RT60), (1000, 3000, 0.65), (3000, TAXA, 0.4)):
        faixa = 1 / (1 + (f / alto) ** 4) * (1 - 1 / (1 + (f / baixo) ** 4) if baixo else 1)
        r += np.fft.irfft(ruido * faixa, n) * 10 ** (-3 * np.maximum(t - ATRASO, 0) / rt)
    r *= np.clip((t - ATRASO) / ATAQUE, 0, 1)
    # Entra sem graves (200 Hz) e sai sem agudos (5 kHz): os dois filtros já vão dentro da resposta.
    r = np.fft.irfft(np.fft.rfft(r) * (f**2 / (f**2 + 200**2)) / (1 + (f / 5000) ** 2), n)
    # Volume fixo, acertado para uma voz falada (a energia dela cai acima de 500 Hz): igual em todas as falas.
    fala = f**2 / (f**2 + 120**2) / (1 + (f / 500) ** 2)
    energia = np.sum(np.abs(np.fft.rfft(r)) ** 2 * fala, axis=1, keepdims=True) / np.sum(fala)
    return r / np.sqrt(energia) * 10 ** (SALA_DB / 20)


def com_sala(voz):
    """Soma a sala à voz. O tamanho não muda: a cauda cabe no silêncio do fim."""
    r = sala()
    n = len(voz)
    fft = 1 << (n + r.shape[1] - 1).bit_length()
    som = voz + np.fft.irfft(np.fft.rfft(voz, fft) * np.fft.rfft(r, fft), fft)[:, :n]
    fim = min(n, int(TAXA * 0.06))
    som[:, n - fim:] *= np.linspace(1, 0, fim)
    return som.T


@lru_cache(None)
def salao():
    """Resposta do salão em estéreo: ruído com RT60 de 2,4 s que escurece enquanto cai (passa-baixa de um polo, a fechar)."""
    n = int(TAXA * (DUAT_RT60 + DUAT_ATRASO))
    t = np.arange(n) / TAXA
    ruido = np.random.default_rng(5).standard_normal((n, 2)) * 10 ** (-3 * t / DUAT_RT60)[:, None]
    k = 0.55 * 0.12 ** (t / DUAT_RT60) + 0.04
    r = np.empty((n, 2))
    y = np.zeros(2)
    for i in range(n):
        y = y + k[i] * (ruido[i] - y)
        r[i] = y
    r *= np.clip(t / DUAT_ATAQUE, 0, 1)[:, None]
    r = np.concatenate([np.zeros((int(TAXA * DUAT_ATRASO), 2)), r])[:n].T
    # Entra sem graves (190 Hz) e sai sem agudos (4,2 kHz): Butterworth de 2ª ordem, os do ffmpeg, já dentro da resposta.
    fft = 1 << (n + TAXA // 10).bit_length()
    f = np.fft.rfftfreq(fft, 1 / TAXA)
    s, z = 1j * f / 190, 1j * f / 4200
    filtros = s**2 / (s**2 + np.sqrt(2) * s + 1) / (z**2 + np.sqrt(2) * z + 1)
    return np.fft.irfft(np.fft.rfft(r, fft) * filtros, fft)[:, :n]


def no_salao(voz):
    """Soma o salão, com o volume médio 8 dB abaixo do da voz. A cauda cabe no silêncio do fim."""
    r = salao()
    n = len(voz)
    fft = 1 << (n + r.shape[1] - 1).bit_length()
    eco = np.fft.irfft(np.fft.rfft(voz, fft) * np.fft.rfft(r, fft), fft)[:, :n]
    medio = np.sqrt(np.mean(eco**2))
    if medio > 0:
        eco *= np.sqrt(np.mean(voz**2)) / medio * 10 ** (DUAT_SALA_DB / 20)
    som = voz + eco
    fim = min(n, int(TAXA * 0.06))
    som[:, n - fim:] *= np.linspace(1, 0, fim)
    return som.T


def medir(som):
    """(volume em LUFS, pico real em dB) de um som em estéreo."""
    alvo = f"loudnorm=I={ALVO_LUFS}:TP={PICO_MAX}:LRA=8:print_format=json"
    _, registro = ffmpeg(som, TAXA, 2, "-af", alvo, "-f", "null", "-")
    m = json.loads(registro[registro.rindex("{"): registro.rindex("}") + 1])
    return float(m["input_i"]), float(m["input_tp"])


def no_volume(som, pico_max=PICO_MAX):
    """O loudnorm em duas passagens: mede e aplica um ganho só, sem bombear. Se um pico passar do teto, só ele é contido."""
    volume, pico = medir(som)
    ganho = ALVO_LUFS - volume
    if not np.isfinite(ganho):
        return som
    som = som * 10 ** (ganho / 20)
    if pico + ganho <= pico_max:
        return som
    teto = 10 ** ((pico_max - 0.3) / 20)
    saida, _ = ffmpeg(som, TAXA, 2, "-af", f"alimiter=limit={teto:.4f}:attack=5:release=60:level=disabled", "-f", "f32le", "-ar", str(TAXA), "-ac", "2", "pipe:1")
    return np.frombuffer(saida, "<f4").reshape(-1, 2)


def quinta_dimensao(som, taxa):
    """Devolve (som em estéreo [n, 2], taxa)."""
    voz = camadas(som, taxa)
    if not voz.size:
        raise RuntimeError("sem áudio")
    return no_volume(com_sala(voz)).astype(np.float32), TAXA


def duat(som, taxa):
    """Devolve (som em estéreo [n, 2], taxa). Os últimos DUAT_CAUDA segundos são só o eco."""
    voz = camadas(som, taxa, DUAT_FILTROS)
    if not voz.size:
        raise RuntimeError("sem áudio")
    return no_volume(no_salao(voz), DUAT_PICO).astype(np.float32), TAXA


if __name__ == "__main__":
    t = np.arange(24000 * 3) / 24000
    teste = sum(np.sin(2 * np.pi * 200 * k * t) / k for k in range(1, 12)) * 0.08 * (np.sin(2 * np.pi * 1.5 * t) > 0)
    som, taxa = quinta_dimensao(teste.astype(np.float32), 24000)
    volume, pico = medir(som)
    assert taxa == TAXA and som.shape[1] == 2 and abs(len(som) / taxa - 3 - SILENCIO) < 0.1, som.shape
    assert abs(volume - ALVO_LUFS) < 0.3 and pico <= PICO_MAX + 0.1, (volume, pico)
    assert np.abs(som[-10:]).max() < 1e-4
    # O fio de grave está lá: uma oitava abaixo de 200 Hz, onde o som de teste não tem nada.
    espectro = np.abs(np.fft.rfft(som[:, 0]))
    f = np.fft.rfftfreq(len(som), 1 / taxa)
    parte = lambda a, b: espectro[(f > a) & (f < b)].max()  # noqa: E731
    fio = 20 * np.log10(parte(92, 108) / parte(190, 210))
    assert -40 < fio < -12, fio
    print(f"efeito ok: {volume:.1f} LUFS, pico {pico:.1f} dB, fio de grave {fio:.0f} dB")

    som, taxa = duat(teste.astype(np.float32), 24000)
    volume, pico = medir(som)
    assert taxa == TAXA and som.shape[1] == 2 and abs(len(som) / taxa - 3 - DUAT_CAUDA) < 0.1, som.shape
    assert abs(volume - ALVO_LUFS) < 0.5 and pico <= DUAT_PICO + 0.1, (volume, pico)
    assert np.abs(som[-10:]).max() < 1e-4
    # A voz desceu para 0,87 do tom, e a camada funda está em 0,63.
    espectro = np.abs(np.fft.rfft(som[:, 0]))
    f = np.fft.rfftfreq(len(som), 1 / taxa)
    fundo = 20 * np.log10(parte(120, 132) / parte(168, 180))
    assert parte(168, 180) > 5 * parte(196, 204) and -30 < fundo < 6, fundo
    print(f"duat ok: {volume:.1f} LUFS, pico {pico:.1f} dB, camada funda {fundo:.0f} dB")
