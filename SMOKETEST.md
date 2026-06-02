# DevSecOps Sentinel — End-to-End Smoketest Plan

## Environment
- **Frontend**: http://10.0.0.225:3000
- **Mock Backend API**: http://10.0.0.225:4000
- **Operator Console**: http://10.0.0.225:3000/debugger

---

## Phase 1: Frontend Navigation & Rendering

### Customer Console (Public Tenant)
- [ ] **Console Home** (`/`) loads without console errors
- [ ] **Dashboard** (`/dashboard`) renders with live KPIs from backend
- [ ] **Security** (`/security`) shows incidents + scans from backend API
- [ ] **Compliance** (`/compliance`) displays frameworks + backend rules
- [ ] **Code Analysis** (`/analysis`) page renders
- [ ] **Infrastructure** (`/infrastructure`) page renders
- [ ] **Reports** (`/reports`) page renders
- [ ] **Billing** (`/billing`) page renders
- [ ] **Users & RBAC** (`/users`) page renders
- [ ] **Policies** (`/policies`) page renders
- [ ] **Settings** (`/settings`) page renders
- [ ] **Documentation** (`/docs`) page renders
- [ ] **404 Not Found** (`/nonexistent`) shows fallback page

### Operator Console (Sentinel)
- [ ] **Sentinel Overview** (`/debugger`) loads with platform KPIs from backend
- [ ] **Debugger Blueprint** (`/debugger/blueprint`) renders
- [ ] **Knowledge Base** (`/debugger/knowledge-base`) renders

### Shell Components
- [ ] TopNav search redirects to correct pages
- [ ] Sidebar navigation highlights active route
- [ ] Region toggle cycles through AWS regions
- [ ] Footer renders compliance badges
- [ ] Floating AssistantBot opens/closes/expands/drags

---

## Phase 2: Backend API Integration

### Health & Metrics
- [ ] `GET /health` returns 200 with all services "connected"
- [ ] `GET /api/v1/metrics/default` returns security/compliance scores

### Security Endpoints
- [ ] `GET /api/v1/incidents` returns incident list with IDs, titles, severity
- [ ] `GET /api/v1/analyze/files` returns scan results with findings

### Compliance Endpoints
- [ ] `GET /api/v1/rules` returns compliance rules with coverage %

### Notifications
- [ ] `GET /api/v1/notifications` returns unread/read notifications

### Admin / Platform
- [ ] `GET /api/v1/admin/platform` returns tenants, regions, KPIs

### Auth
- [ ] `POST /api/auth/login` returns JWT token + user object

---

## Phase 3: End-to-End Data Flow

### Dashboard → Backend
- [ ] Security Score KPI matches backend `metrics.securityScore`
- [ ] Compliance Coverage KPI matches backend `metrics.complianceScore`
- [ ] Code Scans count matches backend `metrics.totalScans`

### Security → Backend
- [ ] Incidents table populated from `/api/v1/incidents`
- [ ] Scan Results table populated from `/api/v1/analyze/files`
- [ ] Severity badges color-coded correctly

### Compliance → Backend
- [ ] Rules list fetched from `/api/v1/rules`
- [ ] Framework coverage bars reflect backend data

### Sentinel → Backend
- [ ] Platform KPIs (tenants, seats, requests) from `/api/v1/admin/platform`
- [ ] Tenant table shows live backend data
- [ ] Region cards show live backend data

---

## Phase 4: Error Handling & Edge Cases

- [ ] Backend offline shows graceful fallback to mock data
- [ ] Network error in API client caught and logged
- [ ] Invalid route shows 404 page
- [ ] Rapid page switching doesn't crash React

---

## Run Commands

```bash
# Check both servers are running
curl http://10.0.0.225:4000/health
curl http://10.0.0.225:3000

# Test key API endpoints
curl http://10.0.0.225:4000/api/v1/incidents
curl http://10.0.0.225:4000/api/v1/rules
curl http://10.0.0.225:4000/api/v1/admin/platform

# Test auth
curl -X POST http://10.0.0.225:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}'
```
