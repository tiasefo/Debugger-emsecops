FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm install --only=production

COPY server.js ./

RUN groupadd -r sentinel && useradd -r -g sentinel sentinel \
    && chown -R sentinel:sentinel /app

USER sentinel

EXPOSE 4000

HEALTHCHECK --interval=20s --timeout=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:4000/health', r => process.exit(r.statusCode===200?0:1))"

CMD ["node", "server.js"]
