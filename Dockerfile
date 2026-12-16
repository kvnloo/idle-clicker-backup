FROM node:22-alpine
WORKDIR /app
COPY index.html ads.txt server.mjs sw.js manifest.webmanifest icon-192.png icon-512.png ./
COPY src ./src
CMD ["node", "server.mjs"]
