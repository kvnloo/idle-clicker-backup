FROM node:22-alpine
WORKDIR /app
COPY index.html server.mjs ./
COPY src ./src
COPY assets ./assets
CMD ["node", "server.mjs"]
