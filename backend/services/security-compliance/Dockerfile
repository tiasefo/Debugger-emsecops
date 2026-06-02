FROM node:20-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --only=production --legacy-peer-deps

COPY src/ ./src/

RUN groupadd -r sentinel && useradd -r -g sentinel sentinel \
    && mkdir -p logs \
    && chown -R sentinel:sentinel /app

USER sentinel

EXPOSE 3005

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3005/health', r => process.exit(r.statusCode===200?0:1))"

CMD ["node", "src/index.js"]
