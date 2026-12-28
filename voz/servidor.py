"""A voz da Escola: lê em voz alta, no nosso servidor, com modelos abertos. Só o site alcança este serviço.

POST /synthesize {text, voice, lang} → {audio_base64, voice}   (WAV de 16 bits; mono, ou estéreo na voz com sala)
GET  /saude → as vozes
"""
import base64
import io
import json
import os
import re
import threading
import wave
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np

from efeito import duat, quinta_dimensao

MODELOS = os.environ.get("MODELOS", "/modelos")
FIOS = int(os.environ.get("FIOS", "3"))
MAX_TEXTO = 4000

# id da voz → (motor, voz nativa, voz que a substitui quando o texto não é em português)
VOZES = {
    "duat": ("kokoro", {"pm_alex": 0.35, "am_onyx": 0.65}, "osiris"),
    "toth": ("kokoro", "pm_alex", "osiris"),
    "isis": ("kokoro", "pf_dora", "maat"),
    "isis5d": ("kokoro", "pf_dora", "maat"),
    "osiris": ("supertonic", "M5", "osiris"),
    "maat": ("supertonic", "F5", "maat"),
}
PADRAO = "duat"
# Uma fala por vez: o processador é dividido com os outros sites do servidor.
VEZ = threading.Lock()


def caminho(*partes):
    return os.path.join(MODELOS, *partes)


def sessao(arquivo):
    import onnxruntime as ort

    o = ort.SessionOptions()
    o.intra_op_num_threads = FIOS
    return ort.InferenceSession(arquivo, o, providers=["CPUExecutionProvider"])


@lru_cache(None)
def kokoro():
    from kokoro_onnx import Kokoro

    return Kokoro.from_session(sessao(caminho("kokoro.onnx")), caminho("kokoro-voices.bin"))


@lru_cache(None)
def supertonic():
    from supertonic import AVAILABLE_LANGUAGES, TTS

    return TTS(model_dir=caminho("supertonic"), auto_download=False, intra_op_num_threads=FIOS), set(AVAILABLE_LANGUAGES)


def pausado(texto, mistura):
    """Uma frase por linha, com 0,75 s entre elas; uma linha vazia separa parágrafos, com 1,3 s. O site já manda assim."""
    k = kokoro()
    estilo = sum(peso * k.get_voice_style(nome) for nome, peso in mistura.items()).astype(np.float32)
    partes, taxa = [], 24000
    for paragrafo in re.split(r"\n\s*\n", texto):
        for i, frase in enumerate(f for f in paragrafo.split("\n") if re.search(r"\w", f)):
            if partes:
                partes.append(np.zeros(int(taxa * (0.75 if i else 1.3)), np.float32))
            som, taxa = k.create(frase.strip(), voice=estilo, speed=0.82, lang="pt-br")
            partes.append(aparar(som, taxa))
    if not partes:
        raise RuntimeError("sem áudio")
    return np.concatenate(partes), taxa


def aparar(som, taxa):
    """Tira o silêncio das pontas de uma frase, para a pausa ser só a que se pediu."""
    som = np.asarray(som, np.float32).reshape(-1)
    alto = np.flatnonzero(np.abs(som) > 0.004)
    if not alto.size:
        return som[:0]
    folga = int(taxa * 0.03)
    som = som[max(0, alto[0] - folga):alto[-1] + folga].copy()
    n = min(folga, som.size)
    som[:n] *= np.linspace(0, 1, n, dtype=np.float32)
    som[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    return som


def falar(texto, voz, lingua):
    """Devolve (som em float32, taxa, voz usada)."""
    voz = voz if voz in VOZES else PADRAO
    if lingua != "pt":
        voz = VOZES[voz][2]
    motor, ref, _ = VOZES[voz]
    if voz == "duat":
        return *duat(*pausado(texto, ref)), voz
    if motor == "kokoro":
        som, taxa = kokoro().create(texto, voice=ref, speed=0.92 if voz == "isis5d" else 0.95, lang="pt-br")
        if voz == "isis5d":
            som, taxa = quinta_dimensao(som, taxa)
        return som, taxa, voz
    tts, linguas = supertonic()
    som, _ = tts.synthesize(texto, voice_style=tts.get_voice_style(ref), lang=lingua if lingua in linguas else "na", speed=0.98, total_steps=8)
    return np.asarray(som).reshape(-1), tts.sample_rate, voz


def wav(som, taxa):
    """Deixa todas as vozes no mesmo volume, sem estourar. O estéreo já vem pronto do efeito."""
    som = np.asarray(som, np.float32)
    canais = 2 if som.ndim == 2 and som.shape[1] == 2 else 1
    som = som.reshape(-1)
    if not som.size:
        raise RuntimeError("sem áudio")
    fala = som[np.abs(som) > 0.01]
    if canais == 1 and fala.size:
        som = som * min(0.12 / float(np.sqrt(np.mean(fala**2))), 0.97 / float(np.max(np.abs(som))))
    b = io.BytesIO()
    with wave.open(b, "wb") as w:
        w.setnchannels(canais)
        w.setsampwidth(2)
        w.setframerate(int(taxa))
        w.writeframes((np.clip(som, -1, 1) * 32767).astype("<i2").tobytes())
    return b.getvalue()


class Pedido(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def responder(self, status, corpo):
        dados = json.dumps(corpo).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(dados)))
        self.end_headers()
        self.wfile.write(dados)

    def do_GET(self):
        self.responder(200, {"vozes": list(VOZES)}) if self.path == "/saude" else self.responder(404, {})

    def do_POST(self):
        try:
            tamanho = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            tamanho = 0
        if self.path != "/synthesize" or not 0 < tamanho <= 64_000:
            self.close_connection = True
            return self.responder(400, {"erro": "pedido inválido"})
        try:
            p = json.loads(self.rfile.read(tamanho))
            texto = str(p["text"]).strip()
        except (ValueError, KeyError, TypeError):
            texto = ""
        if not texto or len(texto) > MAX_TEXTO:
            return self.responder(400, {"erro": "texto inválido"})
        try:
            with VEZ:
                som, taxa, voz = falar(texto, p.get("voice"), str(p.get("lang") or "pt")[:2].lower())
            self.responder(200, {"audio_base64": base64.b64encode(wav(som, taxa)).decode(), "voice": voz})
        except Exception as e:  # noqa: BLE001 — uma fala que falha não derruba o serviço
            print("falha ao falar:", type(e).__name__, str(e)[:200], flush=True)
            self.responder(500, {"erro": "não consegui falar"})

    def log_message(self, *_):
        pass  # o que cada pessoa ouve não vai para o registro


if __name__ == "__main__":
    print("A voz da Escola está no ar.", flush=True)
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORTA", "8005"))), Pedido).serve_forever()
