#!/bin/bash
# ─────────────────────────────────────────────────────────────
#  Sentinel DevSecOps — Full Endpoint Diagnostic Script
# ─────────────────────────────────────────────────────────────

GATEWAY="http://localhost:4000"
INGEST="http://localhost:3000"
ANALYZER="http://localhost:3001"
OBSERVER="http://localhost:3002"
RULES="http://localhost:3003"
NOTIFIER="http://localhost:3004"
COMPLIANCE="http://localhost:3005"

PASS=0
FAIL=0
WARN=0

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ok()   { echo -e "  ${GREEN}✓ PASS${NC}  $1"; ((PASS++)); }
fail() { echo -e "  ${RED}✗ FAIL${NC}  $1"; ((FAIL++)); }
warn() { echo -e "  ${YELLOW}⚠ WARN${NC}  $1"; ((WARN++)); }
hdr()  { echo -e "\n${BLUE}══ $1 ══${NC}"; }

check() {
  local label="$1"
  local url="$2"
  local expected="${3:-200}"
  local extra_args="${4:-}"

  response=$(curl -s -o /tmp/resp.json -w "%{http_code}" --max-time 8 $extra_args "$url" 2>/dev/null)

  if [ "$response" = "$expected" ]; then
    ok "$label  [HTTP $response]"
  elif [ "$response" = "000" ]; then
    fail "$label  [CONNECTION REFUSED / TIMEOUT]"
  else
    fail "$label  [Expected $expected, got HTTP $response]  $(cat /tmp/resp.json 2>/dev/null | head -c 120)"
  fi
}

post_check() {
  local label="$1"
  local url="$2"
  local data="$3"
  local expected="${4:-200}"

  response=$(curl -s -o /tmp/resp.json -w "%{http_code}" --max-time 8 \
    -X POST -H "Content-Type: application/json" -d "$data" "$url" 2>/dev/null)

  if [ "$response" = "$expected" ]; then
    ok "$label  [HTTP $response]"
  elif [ "$response" = "000" ]; then
    fail "$label  [CONNECTION REFUSED / TIMEOUT]"
  else
    fail "$label  [Expected $expected, got HTTP $response]  $(cat /tmp/resp.json 2>/dev/null | head -c 120)"
  fi
}

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║   Sentinel DevSecOps — Endpoint Diagnostic Suite     ║"
echo "╚══════════════════════════════════════════════════════╝"

# ─── 1. Direct Service Health ─────────────────────────────────
hdr "1. Direct Service Health (bypass gateway)"

check "API Gateway       :4000/health"   "$GATEWAY/health"
check "Ingest API        :3000/health"   "$INGEST/health"
check "Security Analyzer :3001/health"   "$ANALYZER/health"
check "Observability     :3002/health"   "$OBSERVER/health"
check "Rules Engine      :3003/health"   "$RULES/health"
check "Notifier          :3004/health"   "$NOTIFIER/health"
check "Security Compliance :3005/health" "$COMPLIANCE/health"

# ─── 2. Auth Flow ─────────────────────────────────────────────
hdr "2. Auth Flow"

TEST_EMAIL="diag_$(date +%s)@sentinel.test"
TEST_PASS="DiagPass2026!"

post_check "Register new user" \
  "$GATEWAY/api/auth/register" \
  "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASS\",\"name\":\"Diag User\"}" \
  "201"

TOKEN=$(curl -s --max-time 8 -X POST -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASS\"}" \
  "$GATEWAY/api/auth/login" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))" 2>/dev/null)

if [ -n "$TOKEN" ]; then
  ok "Login + JWT received  [token: ${TOKEN:0:30}...]"
  ((PASS++))
else
  fail "Login failed — no token returned"
  TOKEN=""
fi

AUTH="-H \"Authorization: Bearer $TOKEN\""

# ─── 3. Gateway → Proxied Routes ──────────────────────────────
hdr "3. Gateway Proxied Routes (with auth)"

if [ -n "$TOKEN" ]; then
  H="-H \"Authorization: Bearer $TOKEN\""

  check "GET /api/v1/metrics/default" \
    "$GATEWAY/api/v1/metrics/default" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/users" \
    "$GATEWAY/api/v1/users" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/tenants" \
    "$GATEWAY/api/v1/tenants" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/billing/plans (public)" \
    "$GATEWAY/api/v1/billing/plans" "200"

  check "GET /api/v1/billing/subscription" \
    "$GATEWAY/api/v1/billing/subscription" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/billing/credits" \
    "$GATEWAY/api/v1/billing/credits" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/admin/dashboard-stats" \
    "$GATEWAY/api/v1/admin/dashboard-stats" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/audit-log" \
    "$GATEWAY/api/v1/audit-log" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/flags" \
    "$GATEWAY/api/v1/flags" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/sandbox/info" \
    "$GATEWAY/api/v1/sandbox/info" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/sandbox/keys" \
    "$GATEWAY/api/v1/sandbox/keys" "200" "-H 'Authorization: Bearer $TOKEN'"

  check "GET /api/v1/api-keys" \
    "$GATEWAY/api/v1/api-keys" "200" "-H 'Authorization: Bearer $TOKEN'"
else
  warn "Skipping auth-protected routes — no token"
fi

# ─── 4. Security Analyzer (direct) ────────────────────────────
hdr "4. Security Analyzer — Direct Tests"

check "GET /analyzers list" "$ANALYZER/analyzers" "200"

# Create a tiny test file and upload it
echo 'const x = eval("1+1")' > /tmp/test_scan.js
SCAN_RESULT=$(curl -s --max-time 30 -X POST \
  -F "files=@/tmp/test_scan.js" \
  -F "projectId=test-project" \
  -F "analyzers=eslint" \
  "$ANALYZER/analyze/files" 2>/dev/null)

SCAN_ID=$(echo "$SCAN_RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('scanId',''))" 2>/dev/null)

if [ -n "$SCAN_ID" ]; then
  ok "POST /analyze/files — scanId: $SCAN_ID"
  ((PASS++))
  check "GET /scan/$SCAN_ID results" "$ANALYZER/scan/$SCAN_ID" "200"
else
  fail "POST /analyze/files — no scanId returned. Response: ${SCAN_RESULT:0:150}"
fi

# ─── 5. Via Gateway (file scan) ───────────────────────────────
hdr "5. File Scan via Gateway (proxied)"

if [ -n "$TOKEN" ]; then
  GW_SCAN=$(curl -s --max-time 30 -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "files=@/tmp/test_scan.js" \
    -F "projectId=test-project" \
    "$GATEWAY/api/v1/analyze/files" 2>/dev/null)

  GW_SCAN_ID=$(echo "$GW_SCAN" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('scanId',''))" 2>/dev/null)

  if [ -n "$GW_SCAN_ID" ]; then
    ok "POST /api/v1/analyze/files via gateway — scanId: $GW_SCAN_ID"
    ((PASS++))
  else
    fail "POST /api/v1/analyze/files via gateway failed. Response: ${GW_SCAN:0:150}"
  fi
else
  warn "Skipping gateway file scan — no token"
fi

# ─── 6. Rules Engine (direct) ─────────────────────────────────
hdr "6. Rules Engine — Direct Tests"

check "GET /v1/rules" "$RULES/v1/rules" "200"
check "GET /v1/incidents" "$RULES/v1/incidents" "200"

# ─── 7. Notifier (direct) ─────────────────────────────────────
hdr "7. Notifier — Direct Tests"

check "GET /v1/notifications" "$NOTIFIER/v1/notifications" "200"

# ─── 8. Observability Collector (direct) ──────────────────────
hdr "8. Observability Collector — Direct Tests"

check "GET /live" "$OBSERVER/live" "200"
check "GET /v1/metrics/:id (test)" "$OBSERVER/v1/metrics/test-project" "200"

# ─── 9. Security Compliance (direct) ──────────────────────────
hdr "9. Security Compliance — Direct Tests"

check "GET /health" "$COMPLIANCE/health" "200"

# ─── 10. Policy Service ────────────────────────────────────────
hdr "10. Policy Service :3006 (may not be running)"
check "GET :3006/health" "http://localhost:3006/health" "200"

# ─── 11. CORS Check ───────────────────────────────────────────
hdr "11. CORS — Check allowed origins"

CORS_RESULT=$(curl -s -I --max-time 5 \
  -H "Origin: http://10.0.0.225:3006" \
  -H "Access-Control-Request-Method: POST" \
  -X OPTIONS \
  "$GATEWAY/api/auth/login" 2>/dev/null | grep -i "access-control-allow-origin")

if echo "$CORS_RESULT" | grep -q "10.0.0.225\|\*"; then
  ok "CORS allows http://10.0.0.225:3006"
else
  fail "CORS does NOT allow http://10.0.0.225:3006 — this is why the UI shows 'Failed to fetch'\n         Current header: $CORS_RESULT"
fi

# ─── 12. Logout ───────────────────────────────────────────────
hdr "12. Cleanup"

if [ -n "$TOKEN" ]; then
  post_check "POST /api/auth/logout" "$GATEWAY/api/auth/logout" "{}" "200"
fi

# ─── Summary ──────────────────────────────────────────────────
TOTAL=$((PASS + FAIL + WARN))
echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║                    RESULTS                          ║"
printf "║  %-52s ║\n" "Total tests : $TOTAL"
printf "║  %-52s ║\n" "$(echo -e "${GREEN}Passed${NC}      : $PASS")"
printf "║  %-52s ║\n" "$(echo -e "${RED}Failed${NC}      : $FAIL")"
printf "║  %-52s ║\n" "$(echo -e "${YELLOW}Warnings${NC}    : $WARN")"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

if [ $FAIL -eq 0 ]; then
  echo -e "${GREEN}All systems operational.${NC}"
else
  echo -e "${RED}$FAIL test(s) failed — check output above for details.${NC}"
fi
echo ""
