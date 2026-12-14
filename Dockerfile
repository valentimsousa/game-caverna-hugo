# Irmãos Labregos: jogo + placar (Node, sem dependências)
FROM node:22-alpine
WORKDIR /app
COPY server.js index.html manifest.webmanifest sw.js ./
COPY css ./css
COPY js ./js
COPY assets ./assets
ENV PORT=8080 DATA_DIR=/data
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
CMD ["node", "server.js"]
