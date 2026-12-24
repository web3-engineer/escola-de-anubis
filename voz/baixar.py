"""Baixa os modelos de voz e confere cada um pela assinatura: se o arquivo de origem mudar, a construção para."""
import hashlib
import os
import sys
import urllib.request

destino = sys.argv[1]
for linha in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos.txt")):
    assinatura, nome, url = linha.split()
    arquivo = os.path.join(destino, nome)
    os.makedirs(os.path.dirname(arquivo), exist_ok=True)
    soma = hashlib.sha256()
    with urllib.request.urlopen(url, timeout=120) as r, open(arquivo, "wb") as f:
        while pedaco := r.read(1 << 20):
            soma.update(pedaco)
            f.write(pedaco)
    if soma.hexdigest() != assinatura:
        sys.exit(f"{nome}: assinatura diferente da esperada")
    print("ok", nome, flush=True)
