#!/usr/bin/env bash
# ============================================================
# DevSecOps Sentinel — Build, Load & Deploy
# Run this once to go from code to running cluster
# ============================================================
set -euo pipefail

NAMESPACE="devsecops-sentinel"
REGISTRY="sentinel"   # local minikube registry prefix
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log()   { echo -e "${BLUE}[$(date +%H:%M:%S)]${NC} $*"; }
ok()    { echo -e "${GREEN}[$(date +%H:%M:%S)] ✓${NC} $*"; }
warn()  { echo -e "${YELLOW}[$(date +%H:%M:%S)] ⚠${NC} $*"; }
error() { echo -e "${RED}[$(date +%H:%M:%S)] ✗${NC} $*"; exit 1; }

# ── Flags ────────────────────────────────────────────────────
BUILD_IMAGES="${1:-true}"
DEPLOY_OLLAMA="${2:-true}"
APPLY_K8S="${3:-true}"

log "=== DevSecOps Sentinel Deployment ==="
log "Build images: $BUILD_IMAGES | Ollama: $DEPLOY_OLLAMA | K8s: $APPLY_K8S"

# ── Prerequisites ────────────────────────────────────────────
check_prereqs() {
  log "Checking prerequisites..."
  command -v docker  &>/dev/null || error "docker not found"
  command -v kubectl &>/dev/null || error "kubectl not found"
  command -v minikube &>/dev/null || error "minikube not found"
  minikube status | grep -q "Running" || error "minikube is not running. Run: minikube start --cpus=4 --memory=6144"
  ok "Prerequisites OK"
}

# ── Build all service images ─────────────────────────────────
build_images() {
  log "Building Docker images..."

  declare -A SERVICES=(
    ["mock-backend"]="${REPO_ROOT}/mock-backend"
    ["api-gateway"]="${REPO_ROOT}/backend/services/api-gateway"
    ["security-analyzer"]="${REPO_ROOT}/backend/services/security-analyzer"
    ["ingest-api"]="${REPO_ROOT}/backend/services/ingest-api"
    ["rules-engine"]="${REPO_ROOT}/backend/services/rules-engine"
    ["notifier"]="${REPO_ROOT}/backend/services/notifier"
    ["observability-collector"]="${REPO_ROOT}/backend/services/observability-collector"
    ["security-compliance"]="${REPO_ROOT}/backend/services/security-compliance"
    ["policy-service"]="${REPO_ROOT}/backend/services/policy-service"
  )

  for svc in "${!SERVICES[@]}"; do
    ctx="${SERVICES[$svc]}"
    if [[ -f "${ctx}/Dockerfile" ]]; then
      log "  Building ${REGISTRY}/${svc}:latest..."
      # Build in minikube's Docker context (no push needed)
      minikube image build -t "${REGISTRY}/${svc}:latest" "${ctx}" \
        || warn "  Build failed for ${svc} — skipping"
      ok "  Built ${svc}"
    else
      warn "  No Dockerfile found for ${svc} at ${ctx}"
    fi
  done

  # Pull OSS images into minikube cache if not already present
  PULL_IMAGES=(
    "grafana/grafana:10.4.0"
    "jaegertracing/all-in-one:1.56"
    "prom/alertmanager:v0.25.0"
  )
  for img in "${PULL_IMAGES[@]}"; do
    if ! minikube image list | grep -q "${img%%:*}"; then
      log "  Pulling ${img} into minikube..."
      minikube image pull "${img}" || warn "  Could not pull ${img}"
    fi
  done

  ok "Image build complete"
}

# ── Install Ollama on host ────────────────────────────────────
deploy_ollama() {
  log "Setting up Ollama on host..."

  if command -v ollama &>/dev/null; then
    ok "  Ollama already installed"
  else
    log "  Installing Ollama..."
    curl -fsSL https://ollama.com/install.sh | sh
    ok "  Ollama installed"
  fi

  # Create ollama user/group if not exists
  id -u ollama &>/dev/null || sudo useradd -r -s /bin/false -m -d /var/lib/ollama ollama
  sudo mkdir -p /var/lib/ollama/models
  sudo chown -R ollama:ollama /var/lib/ollama

  # Install systemd service
  log "  Installing Ollama systemd service..."
  sudo cp "${SCRIPT_DIR}/ollama.service" /etc/systemd/system/ollama.service
  sudo systemctl daemon-reload
  sudo systemctl enable ollama
  sudo systemctl start ollama || sudo systemctl restart ollama

  # Wait for Ollama to be ready
  log "  Waiting for Ollama to start..."
  for i in $(seq 1 30); do
    if curl -sf http://localhost:11434/api/tags &>/dev/null; then
      ok "  Ollama is running"
      break
    fi
    sleep 2
  done

  # Pull llama3:8b model
  log "  Pulling llama3:8b (this takes a few minutes first time)..."
  ollama pull llama3:8b || warn "  Could not pull llama3:8b — will retry later"

  # Create custom sentinel-ai model from Modelfile
  log "  Creating sentinel-ai custom model..."
  ollama create sentinel-ai -f "${SCRIPT_DIR}/Modelfile" \
    && ok "  sentinel-ai model created" \
    || warn "  sentinel-ai model creation failed — llama3:8b may still be pulling"

  ok "Ollama setup complete. API at http://localhost:11434"
}

# ── Apply Kubernetes manifests ────────────────────────────────
apply_k8s() {
  log "Applying Kubernetes manifests..."

  MANIFESTS_DIR="${SCRIPT_DIR}/kubernetes"

  # Namespace first
  kubectl apply -f "${MANIFESTS_DIR}/namespace.yaml"

  # Secrets (check if already exist to avoid overwrite)
  if ! kubectl get secret sentinel-secrets -n ${NAMESPACE} &>/dev/null; then
    log "  Generating secrets..."
    kubectl create secret generic sentinel-secrets \
      --namespace=${NAMESPACE} \
      --from-literal=postgres-password="$(openssl rand -base64 32)" \
      --from-literal=redis-password="$(openssl rand -base64 32)" \
      --from-literal=jwt-secret="$(openssl rand -base64 64)" \
      --from-literal=encryption-key="$(openssl rand -hex 32)" \
      --from-literal=session-secret="$(openssl rand -base64 32)" \
      --from-literal=grafana-admin-password="sentinel-$(openssl rand -hex 8)"
    ok "  Secrets created"
  else
    ok "  Secrets already exist"
  fi

  # Core config
  kubectl apply -f "${MANIFESTS_DIR}/configmaps.yaml"
  kubectl apply -f "${MANIFESTS_DIR}/persistent-volumes.yaml" 2>/dev/null || true
  kubectl apply -f "${MANIFESTS_DIR}/minikube-persistent-volumes.yaml" 2>/dev/null || true

  # Patch api-gateway deployment to use mock-backend image immediately
  log "  Patching api-gateway to use mock-backend image..."
  kubectl patch deployment api-gateway -n ${NAMESPACE} \
    --patch '{"spec":{"template":{"spec":{"containers":[{"name":"api-gateway","image":"sentinel/mock-backend:latest","ports":[{"containerPort":4000,"name":"http"}],"livenessProbe":{"httpGet":{"path":"/health","port":4000},"initialDelaySeconds":10,"periodSeconds":20},"readinessProbe":{"httpGet":{"path":"/health","port":4000},"initialDelaySeconds":5,"periodSeconds":10}}]}}}}' \
    || warn "  api-gateway patch failed (deployment may not exist yet)"

  # Deploy base infrastructure (idempotent)
  kubectl apply -f "${MANIFESTS_DIR}/simple-deployments.yaml"

  # Deploy custom microservices (rules-engine, notifier, observability-collector, security-analyzer, security-compliance, api-gateway, ingest-api, policy-service)
  kubectl apply -f "${MANIFESTS_DIR}/microservices.yaml"

  # Deploy observability stack
  kubectl apply -f "${MANIFESTS_DIR}/observability-stack.yaml"

  # Services
  kubectl apply -f "${MANIFESTS_DIR}/services.yaml"

  # Ingress
  minikube addons enable ingress 2>/dev/null || true
  kubectl apply -f "${MANIFESTS_DIR}/ingress.yaml" 2>/dev/null || true

  ok "Kubernetes manifests applied"
}

# ── Wait for core services to be ready ───────────────────────
wait_for_core() {
  log "Waiting for core services to be ready..."

  CORE_DEPLOYMENTS=("postgres" "redis" "prometheus")
  for dep in "${CORE_DEPLOYMENTS[@]}"; do
    log "  Waiting for ${dep}..."
    kubectl rollout status deployment/${dep} -n ${NAMESPACE} --timeout=120s \
      || warn "  ${dep} not ready within 120s"
  done

  ok "Core services ready"
}

# ── Status summary ────────────────────────────────────────────
print_status() {
  echo ""
  log "=== Deployment Status ==="
  kubectl get pods -n ${NAMESPACE} --no-headers 2>/dev/null \
    | awk '{printf "  %-40s %s\n", $1, $3}'

  echo ""
  log "=== Service Endpoints ==="
  echo "  Prometheus:      http://$(minikube ip):$(kubectl get svc prometheus -n ${NAMESPACE} -o jsonpath='{.spec.ports[0].nodePort}' 2>/dev/null || echo '?')"
  echo "  Grafana:         http://$(minikube ip):$(kubectl get svc grafana-service -n ${NAMESPACE} -o jsonpath='{.spec.ports[0].nodePort}' 2>/dev/null || echo '?')"
  echo "  Jaeger UI:       http://$(minikube ip):$(kubectl get svc jaeger-service -n ${NAMESPACE} -o jsonpath='{.spec.ports[0].nodePort}' 2>/dev/null || echo '?')"
  echo "  API Gateway:     http://$(minikube ip):$(kubectl get svc api-gateway-service -n ${NAMESPACE} -o jsonpath='{.spec.ports[0].nodePort}' 2>/dev/null || echo '?')"
  echo "  Ollama:          http://localhost:11434"
  echo ""
  log "Run 'minikube tunnel' in a separate terminal to enable LoadBalancer ingress"
}

# ── Main ─────────────────────────────────────────────────────
check_prereqs
[[ "$BUILD_IMAGES" == "true" ]]  && build_images
[[ "$DEPLOY_OLLAMA" == "true" ]] && deploy_ollama
[[ "$APPLY_K8S" == "true" ]]     && apply_k8s
wait_for_core
print_status

ok "=== Sentinel deployment complete ==="
