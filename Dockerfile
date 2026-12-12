FROM node:22-alpine
WORKDIR /app
COPY index.html ads.txt server.mjs ./
COPY src ./src
CMD ["node", "server.mjs"]
