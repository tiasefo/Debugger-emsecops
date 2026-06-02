# Sentinel Platform Deployment Guide

## Overview

This guide provides comprehensive instructions for deploying the Unified DevSecOps Sentinel Platform to production Kubernetes clusters.

## Prerequisites

### Infrastructure Requirements

- **Kubernetes Cluster**: v1.24+ with RBAC enabled
- **Node Requirements**:
  - Minimum 3 nodes (1 master, 2 workers)
  - Each node: 4+ CPU, 16GB+ RAM, 100GB+ SSD storage
  - Node labels: `node-type=database`, `node-type=cache`, `node-type=monitoring`, `node-type=backup`

### Storage Requirements

- **Persistent Storage**: 2TB+ total storage
  - PostgreSQL: 100GB (SSD, fast-ssd class)
  - Redis: 20GB (SSD, fast-ssd class)
  - Logs: 500GB (NFS, nfs class)
  - Backups: 1TB (Standard, standard class)
  - Monitoring: 200GB (SSD, fast-ssd class)
  - Security: 50GB (SSD, fast-ssd class)

### Network Requirements

- **Load Balancer**: External LB for ingress (AWS ELB, GCP LB, etc.)
- **SSL/TLS**: Wildcard certificate for `*.sentinel.devsecops.com`
- **DNS**: A records for API, app, and monitoring endpoints
- **Firewall**: Open ports 80, 443, 22 (SSH only for admin access)

### External Services

- **Email**: SMTP server for notifications
- **Slack**: Webhook URL for alerts
- **Twilio**: Account SID and Auth Token for SMS alerts
- **PagerDuty**: API key for incident management
- **AWS**: S3 bucket for backup storage (optional)

## Quick Start

### 1. Clone Repository

```bash
git clone https://github.com/your-org/sentinel-platform.git
cd sentinel-platform/deployment/kubernetes
```

### 2. Configure Secrets

```bash
# Create namespace
kubectl create namespace devsecops-sentinel

# Generate secrets
openssl rand -base64 32 > jwt-secret.b64
openssl rand -base64 32 > encryption-key.b64
openssl rand -base64 32 > session-secret.b64

# Update secrets.yaml with actual values
# Replace all base64 encoded values with your secure values
```

### 3. Deploy Infrastructure

```bash
# Deploy core infrastructure
kubectl apply -f namespace.yaml
kubectl apply -f configmaps.yaml
kubectl apply -f secrets.yaml
kubectl apply -f persistent-volumes.yaml

# Deploy monitoring stack
kubectl apply -f monitoring.yaml

# Deploy security components
kubectl apply -f security/pod-security-policies.yaml
kubectl apply -f security/security-hardening.yaml

# Deploy applications
kubectl apply -f deployments.yaml
kubectl apply -f services.yaml
kubectl apply -f ingress.yaml
kubectl apply -f network-policies.yaml
kubectl apply -f hpa.yaml

# Deploy backup system
kubectl apply -f backup/backup-cronjob.yaml
```

### 4. Verify Deployment

```bash
# Check pod status
kubectl get pods -n devsecops-sentinel

# Check services
kubectl get services -n devsecops-sentinel

# Check ingress
kubectl get ingress -n devsecops-sentinel

# Verify health endpoints
curl https://api.sentinel.devsecops.com/health
curl https://app.sentinel.devsecops.com/
```

## Detailed Configuration

### Environment Variables

#### Database Configuration
```yaml
POSTGRES_HOST: "postgres-service.devsecops-sentinel.svc.cluster.local"
POSTGRES_PORT: "5432"
POSTGRES_DB: "sentinel_prod"
POSTGRES_USER: "sentinel_user"
POSTGRES_PASSWORD: "your-secure-password"
```

#### Redis Configuration
```yaml
REDIS_HOST: "redis-service.devsecops-sentinel.svc.cluster.local"
REDIS_PORT: "6379"
REDIS_PASSWORD: "your-redis-password"
```

#### Security Configuration
```yaml
JWT_SECRET: "your-super-secure-jwt-secret-key"
JWT_EXPIRES_IN: "24h"
ENCRYPTION_KEY: "your-32-character-encryption-key"
SESSION_SECRET: "your-session-secret"
```

#### Monitoring Configuration
```yaml
PROMETHEUS_PORT: "9090"
GRAFANA_PORT: "3000"
JAEGER_PORT: "16686"
ENABLE_METRICS: "true"
ENABLE_TRACING: "true"
```

### SSL/TLS Configuration

#### Automatic Certificate Management (Recommended)

```bash
# Install cert-manager
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.12.0/cert-manager.yaml

# Create cluster issuer
cat <<EOF | kubectl apply -f -
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: admin@sentinel.devsecops.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
    - http01:
        ingress:
          class: nginx
EOF
```

#### Manual Certificate Configuration

```bash
# Generate certificates
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout sentinel.key -out sentinel.crt \
  -subj "/C=US/ST=State/L=City/O=Organization/CN=*.sentinel.devsecops.com"

# Create TLS secret
kubectl create secret tls sentinel-tls \
  --cert=sentinel.crt \
  --key=sentinel.key \
  -n devsecops-sentinel
```

### Backup Configuration

#### AWS S3 Backup (Optional)

```yaml
# Add to backup-secrets
aws-s3-bucket: "sentinel-backups-prod"
aws-access-key: "AKIA..."
aws-secret-key: "your-secret-key"
```

#### Local Backup Only

```yaml
# Set empty values to disable cloud backup
aws-s3-bucket: ""
aws-access-key: ""
aws-secret-key: ""
```

## High Availability Setup

### Database HA

```yaml
# PostgreSQL with Patroni (example configuration)
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: postgres-cluster
  namespace: devsecops-sentinel
spec:
  instances: 3
  primaryUpdateStrategy: unsupervised
  postgresql:
    parameters:
      max_connections: "200"
      shared_buffers: "256MB"
      effective_cache_size: "1GB"
  bootstrap:
    initdb:
      database: sentinel_prod
      owner: sentinel_user
      secret:
        name: postgres-credentials
  storage:
    size: 100Gi
    storageClass: fast-ssd
  monitoring:
    enabled: true
```

### Redis HA

```yaml
# Redis with Redis Sentinel (example configuration)
apiVersion: v1
kind: StatefulSet
metadata:
  name: redis-ha
  namespace: devsecops-sentinel
spec:
  replicas: 3
  serviceName: redis-ha
  template:
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        command:
        - redis-server
        - --port
        - "6379"
        - --cluster-enabled
        - "yes"
        - --cluster-config-file
        - /data/nodes.conf
        - --cluster-node-timeout
        - "5000"
        - --appendonly
        - "yes"
        - --protected-mode
        - "no"
```

## Monitoring and Observability

### Prometheus Configuration

```yaml
# Prometheus retention and performance
global:
  scrape_interval: 15s
  evaluation_interval: 15s
  external_labels:
    cluster: 'production'
    region: 'us-west-2'

storage:
  tsdb:
    retention.time: 30d
    retention.size: 50GB
```

### Grafana Dashboards

Pre-configured dashboards include:
- **System Overview**: CPU, memory, network, disk
- **Application Metrics**: Request rates, error rates, latency
- **Security Monitoring**: Failed logins, security events
- **Compliance Metrics**: Policy compliance, audit logs
- **Incident Response**: MTTR, incident trends

### Alerting Rules

```yaml
# Critical alerts
- alert: HighErrorRate
  expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
  for: 5m
  labels:
    severity: critical
  annotations:
    summary: "High error rate detected"
    description: "Error rate is {{ $value }} errors per second"

- alert: DatabaseDown
  expr: up{job="postgres"} == 0
  for: 1m
  labels:
    severity: critical
  annotations:
    summary: "PostgreSQL database is down"
    description: "PostgreSQL database has been down for more than 1 minute"
```

## Security Hardening

### Network Policies

```yaml
# Default deny all traffic
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: devsecops-sentinel
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  - Egress
  ingress: []
  egress: []
```

### Pod Security Policies

```yaml
# Restricted PSP for applications
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: sentinel-restricted
spec:
  privileged: false
  allowPrivilegeEscalation: false
  requiredDropCapabilities:
    - ALL
  runAsUser:
    rule: 'MustRunAsNonRoot'
  readOnlyRootFilesystem: true
```

### Runtime Security

```yaml
# Falco security monitoring
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: falco
spec:
  template:
    spec:
      containers:
      - name: falco
        image: falcosecurity/falco:0.34.1
        securityContext:
          capabilities:
            add:
            - SYS_PTRACE
```

## Backup and Disaster Recovery

### Backup Schedule

- **PostgreSQL**: Daily at 2:00 AM, 30-day retention
- **Redis**: Daily at 3:00 AM, 30-day retention
- **Application**: Weekly on Sunday at 4:00 AM, 90-day retention

### Disaster Recovery Procedures

#### 1. Database Recovery

```bash
# List available backups
kubectl get jobs -n devsecops-sentinel | grep postgres-backup

# Restore from backup
kubectl create job postgres-restore \
  --from=cronjob/postgres-backup \
  -n devsecops-sentinel \
  --dry-run=client -o yaml | \
  sed 's/backup/restore/g' | \
  sed 's/POSTGRES_DB/sentinel_prod_restore/g' | \
  kubectl apply -f -
```

#### 2. Application Recovery

```bash
# Restore application manifests
kubectl apply -f /backups/kubernetes-manifests/

# Restore application data
kubectl cp backup-data/ app-pod:/app/
```

### Testing Backup Integrity

```bash
# Test backup restoration
kubectl create job backup-test \
  --from=cronjob/postgres-backup \
  -n devsecops-sentinel \
  --dry-run=client -o yaml | \
  kubectl apply -f -

# Verify backup integrity
kubectl logs job/backup-test -n devsecops-sentinel
```

## Performance Tuning

### Resource Limits

```yaml
# Production resource recommendations
apiVersion: v1
kind: LimitRange
metadata:
  name: sentinel-limits
  namespace: devsecops-sentinel
spec:
  limits:
  - default:
      cpu: "500m"
      memory: "512Mi"
    defaultRequest:
      cpu: "100m"
      memory: "128Mi"
  - type: Container
    max:
      cpu: "2"
      memory: "4Gi"
    min:
      cpu: "50m"
      memory: "64Mi"
```

### Horizontal Pod Autoscaling

```yaml
# HPA configuration
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-gateway-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-gateway
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

### Vertical Pod Autoscaling (Optional)

```bash
# Install VPA
kubectl apply -f https://github.com/kubernetes/autoscaler/releases/download/vertical-pod-autoscaler-v0.9.0/vertical-pod-autoscaler.yaml

# Create VPA
cat <<EOF | kubectl apply -f -
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: api-gateway-vpa
  namespace: devsecops-sentinel
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-gateway
  updatePolicy:
    updateMode: "Auto"
  resourcePolicy:
    containerPolicies:
    - containerName: api-gateway
      maxAllowed:
        cpu: 2
        memory: 4Gi
      minAllowed:
        cpu: 100m
        memory: 128Mi
EOF
```

## Troubleshooting

### Common Issues

#### 1. Pod Not Starting

```bash
# Check pod status
kubectl describe pod <pod-name> -n devsecops-sentinel

# Check pod logs
kubectl logs <pod-name> -n devsecops-sentinel

# Check events
kubectl get events -n devsecops-sentinel --sort-by=.metadata.creationTimestamp
```

#### 2. Database Connection Issues

```bash
# Check database pod
kubectl get pods -n devsecops-sentinel -l component=database

# Test database connection
kubectl exec -it postgres-<pod-id> -n devsecops-sentinel -- psql -U sentinel_user -d sentinel_prod -c "SELECT 1;"

# Check database logs
kubectl logs postgres-<pod-id> -n devsecops-sentinel
```

#### 3. Ingress Issues

```bash
# Check ingress status
kubectl get ingress -n devsecops-sentinel

# Check ingress controller logs
kubectl logs -n ingress-nginx deployment/ingress-nginx-controller

# Test ingress endpoint
curl -v https://api.sentinel.devsecops.com/health
```

#### 4. High Memory/CPU Usage

```bash
# Check resource usage
kubectl top pods -n devsecops-sentinel

# Check HPA status
kubectl get hpa -n devsecops-sentinel

# Check node resources
kubectl describe nodes
```

### Debug Commands

```bash
# Get comprehensive cluster status
kubectl cluster-info

# Check all resources in namespace
kubectl get all -n devsecops-sentinel

# Check resource quotas
kubectl get resourcequota -n devsecops-sentinel

# Check network policies
kubectl get networkpolicy -n devsecops-sentinel

# Check security contexts
kubectl get pods -n devsecops-sentinel -o jsonpath='{.items[*].spec.securityContext}'
```

## Maintenance

### Rolling Updates

```bash
# Update application image
kubectl set image deployment/api-gateway \
  api-gateway=sentinel/api-gateway:v2.0.0 \
  -n devsecops-sentinel

# Monitor rollout status
kubectl rollout status deployment/api-gateway -n devsecops-sentinel

# Rollback if needed
kubectl rollout undo deployment/api-gateway -n devsecops-sentinel
```

### Certificate Renewal

```bash
# Check certificate expiration
kubectl get certificate -n devsecops-sentinel

# Force certificate renewal
kubectl delete certificate sentinel-tls -n devsecops-sentinel

# Verify new certificate
kubectl describe certificate sentinel-tls -n devsecops-sentinel
```

### Log Rotation

```bash
# Check log retention
kubectl describe configmap monitoring-config -n devsecops-sentinel

# Update log retention
kubectl patch configmap monitoring-config -n devsecops-sentinel \
  --patch '{"data":{"prometheus.yml":"...storage.tsdb.retention.time=60d..."}}'
```

## Security Best Practices

### 1. Regular Updates

```bash
# Update Kubernetes
kubectl get nodes
kubectl drain <node-name>
kubectl upgrade node <node-name>
kubectl uncordon <node-name>
```

### 2. Security Scanning

```bash
# Scan images with Trivy
trivy image sentinel/api-gateway:latest

# Scan running pods
kubectl get pods -n devsecops-sentinel -o name | xargs -I {} kubectl exec {} -- trivy fs /
```

### 3. Access Control

```bash
# Review RBAC policies
kubectl get roles,rolebindings -n devsecops-sentinel

# Review service accounts
kubectl get serviceaccounts -n devsecops-sentinel
```

### 4. Audit Logging

```bash
# Enable audit logging
kubectl edit configmap audit-config -n kube-system

# Review audit logs
kubectl logs -n kube-system audit-policy-controller
```

## Support

### Getting Help

- **Documentation**: https://docs.sentinel.devsecops.com
- **Support**: support@sentinel.devsecops.com
- **Community**: https://community.sentinel.devsecops.com
- **Issues**: https://github.com/your-org/sentinel-platform/issues

### Emergency Contacts

- **On-call Engineering**: +1-555-SENTINEL
- **Security Team**: security@sentinel.devsecops.com
- **Infrastructure Team**: infra@sentinel.devsecops.com

### Escalation Procedures

1. **Level 1**: Check documentation and run basic troubleshooting
2. **Level 2**: Contact on-call engineering team
3. **Level 3**: Escalate to security team for security incidents
4. **Level 4**: Executive escalation for critical outages

---

**Last Updated**: 2024-06-01  
**Version**: 1.0.0  
**Environment**: Production
