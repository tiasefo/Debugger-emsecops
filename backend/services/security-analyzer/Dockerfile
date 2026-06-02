# Security Analyzer — Node.js + multi-tool binary layer
# Installs: semgrep, bandit, ast-grep, pmd, codeql
FROM node:20-slim AS base

# ── System deps & Python (for semgrep + bandit) ─────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip pipx git curl unzip ca-certificates \
    default-jre-headless \
    && rm -rf /var/lib/apt/lists/*

# ── Semgrep ──────────────────────────────────────────────────────────────────
RUN pip3 install --no-cache-dir semgrep --break-system-packages

# ── Bandit ───────────────────────────────────────────────────────────────────
RUN pip3 install --no-cache-dir bandit --break-system-packages

# ── ast-grep (optional — continues if download fails) ───────────────────────
RUN ASG_URL="https://github.com/ast-grep/ast-grep/releases/download/0.22.5/ast-grep-x86_64-unknown-linux-gnu.tar.gz" \
    && curl -fsSL --retry 2 --retry-delay 3 "$ASG_URL" | tar -xz -C /usr/local/bin ast-grep \
    && chmod +x /usr/local/bin/ast-grep \
    || echo "WARNING: ast-grep download failed — tool will be unavailable"

# ── PMD (optional) ───────────────────────────────────────────────────────────
ENV PMD_VERSION=7.0.0
RUN curl -fsSL --retry 2 --retry-delay 3 \
    "https://github.com/pmd/pmd/releases/download/pmd_releases/${PMD_VERSION}/pmd-dist-${PMD_VERSION}-bin.zip" \
    -o /tmp/pmd.zip \
    && unzip -q /tmp/pmd.zip -d /opt/ \
    && mv /opt/pmd-bin-${PMD_VERSION} /opt/pmd \
    && ln -s /opt/pmd/bin/pmd /usr/local/bin/pmd \
    && rm /tmp/pmd.zip \
    || echo "WARNING: PMD download failed — tool will be unavailable"

# ── CodeQL (optional — large download, skip gracefully) ──────────────────────
ENV CODEQL_VERSION=2.16.2
RUN curl -fsSL --retry 2 --retry-delay 3 \
    "https://github.com/github/codeql-action/releases/download/codeql-bundle-v${CODEQL_VERSION}/codeql-bundle-linux64.tar.gz" \
    -o /tmp/codeql.tar.gz \
    && tar -xz -C /opt/ -f /tmp/codeql.tar.gz \
    && ln -s /opt/codeql/codeql /usr/local/bin/codeql \
    && rm /tmp/codeql.tar.gz \
    || echo "WARNING: CodeQL download failed — tool will be unavailable"

# ── Trivy (SCA + IaC scanner) ─────────────────────────────────────────────
RUN curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh \
    | sh -s -- -b /usr/local/bin v0.48.3 \
    || echo "WARNING: Trivy download failed — tool will be unavailable"

# ── detect-secrets (secrets scanner) ──────────────────────────────────────
RUN pip3 install --no-cache-dir detect-secrets --break-system-packages \
    || echo "WARNING: detect-secrets install failed"

# ── App ──────────────────────────────────────────────────────────────────────
WORKDIR /app

COPY package*.json ./
RUN npm install --only=production

COPY src/ ./src/

# Non-root user
RUN groupadd -r sentinel && useradd -r -g sentinel sentinel \
    && mkdir -p logs \
    && chown -R sentinel:sentinel /app

USER sentinel

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/health', r => process.exit(r.statusCode===200?0:1))"

CMD ["node", "src/index.js"]
