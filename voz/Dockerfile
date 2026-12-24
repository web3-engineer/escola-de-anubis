# A voz da Escola (ver servidor.py). Os modelos ficam numa camada própria: só baixam de novo se modelos.txt mudar.
FROM python:3.12-slim-bookworm
WORKDIR /app
COPY baixar.py modelos.txt ./
RUN python baixar.py /modelos
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY servidor.py ./
ENV HF_HUB_OFFLINE=1 HOME=/tmp PYTHONUNBUFFERED=1
USER nobody
EXPOSE 8005
CMD ["python", "servidor.py"]
