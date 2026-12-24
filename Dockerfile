FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
# O Next grava estes valores públicos no JavaScript do navegador: trocar qualquer um exige construir de novo.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY
ARG NEXT_PUBLIC_PASSKEY
ARG APP_VERSAO
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_VAPID_PUBLIC_KEY=$NEXT_PUBLIC_VAPID_PUBLIC_KEY \
    NEXT_PUBLIC_PASSKEY=$NEXT_PUBLIC_PASSKEY \
    APP_VERSAO=$APP_VERSAO
COPY . .
RUN test -n "$NEXT_PUBLIC_SUPABASE_URL" -a -n "$NEXT_PUBLIC_SUPABASE_ANON_KEY" -a -n "$APP_VERSAO" \
    || (echo "Faltam NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY ou APP_VERSAO" && exit 1)
# Sem guardar o cache do Next entre publicações: com ele, o CSS já saiu uma edição atrás do código.
RUN npm run build && npm run build:agendador

FROM node:22-bookworm-slim
# ffmpeg: converte os vídeos e áudios da tribo. /midias é o volume onde eles ficam.
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /midias/gravacoes && chown -R node:node /midias && chmod 777 /midias/gravacoes
WORKDIR /app
ARG APP_VERSAO
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 MIDIAS_DIR=/midias APP_VERSAO=$APP_VERSAO
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/dist/agendador.cjs /app/dist/midias.cjs /app/dist/ressonancia.cjs ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
