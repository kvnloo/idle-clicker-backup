FROM node:22-alpine
WORKDIR /app
COPY index.html server.mjs ./
COPY src ./src
CMD ["node", "server.mjs"]
