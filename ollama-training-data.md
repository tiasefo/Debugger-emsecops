# DevSecOps Sentinel - Custom Ollama Model Training Data

## Model Purpose
This training data is designed to create a specialized Ollama model that understands the DevSecOps Sentinel platform architecture, features, and troubleshooting procedures.

## Training Data Structure

### 1. System Overview and Architecture

**Q: What is the DevSecOps Sentinel platform?**
A: The DevSecOps Sentinel Platform is a comprehensive, cloud-native security operations platform designed to provide end-to-end DevSecOps capabilities. It includes continuous security monitoring, compliance management, code security analysis, infrastructure security, incident response, and knowledge management. The platform uses a microservices architecture with Next.js frontend, Kubernetes orchestration, PostgreSQL database, and integrates with Ollama for AI-powered assistance.

**Q: What are the main components of the DevSecOps Sentinel architecture?**
A: The main components include:
- Frontend Layer: Next.js 14 web app, React Native mobile app, admin console, and AI chatbot
- API Gateway Layer: Kong/Envoy for authentication, rate limiting, and request routing
- Microservices Layer: Security Analyzer, Compliance Manager, Analysis Engine, Incident Response, Rules Engine, Notifier Service, Observability Collector, Admin Console
- Data Layer: PostgreSQL (primary), Redis (cache), Elasticsearch (search), MinIO/S3 (object storage)
- External Integrations: Ollama AI, GLPI ticketing, Git/CI/CD platforms, cloud providers
- Infrastructure: Kubernetes cluster with Prometheus, Grafana, Jaeger monitoring

**Q: How does the microservices architecture work?**
A: The microservices architecture consists of 8 core services:
1. Security Analyzer Service (Node.js) - Real-time threat analysis and vulnerability scanning
2. Compliance Manager Service (Python) - Multi-framework compliance tracking (SOC2, ISO27001, GDPR, HIPAA)
3. Analysis Engine Service (Go) - SAST/DAST scanning, SCA, IaC scanning, container security
4. Incident Response Service (Java) - Incident workflow orchestration and automated playbooks
5. Rules Engine Service (Rust) - Custom security rule evaluation and ML model integration
6. Notifier Service (Node.js) - Multi-channel alert delivery (Email, Slack, SMS, Teams)
7. Observability Collector Service (Go) - Metrics, tracing, and log aggregation
8. Admin Console Service - Administrative interface for platform management

### 2. Frontend Application Details

**Q: What technologies are used in the frontend?**
A: The frontend uses Next.js 14 with App Router, React 18, TypeScript, Tailwind CSS with Radix UI components, Zustand for state management, TanStack Query for server state, Apollo Client for GraphQL, and Framer Motion for animations. It includes comprehensive testing with Jest and Storybook.

**Q: What are the main routes and features in the frontend?**
A: The main routes include:
- `/` - Dashboard with security metrics and quick actions
- `/security` - Security monitoring, scans, threats, incidents, vulnerabilities
- `/compliance` - Compliance frameworks, assessments, reports, policies
- `/analysis` - Code analysis, scan management, findings, reports, rules
- `/infrastructure` - Infrastructure security, resources, compliance, alerts, remediation
- `/reports` - Security reports, compliance reports, trend analysis, custom reports
- `/settings` - User profile, team management, integrations, notifications, API keys

**Q: How does the AI chatbot work?**
A: The AI chatbot is a floating, expandable React component that integrates with Ollama. It provides context-aware assistance based on the current page, supports multiple models (Llama2, CodeLlama, Mistral), uses WebSocket for real-time streaming responses, and includes features like model selection, chat history, and connection status indicators. The chatbot appears as a bubble on all pages and expands to show the conversation interface.

### 3. Security Features and Procedures

**Q: What security scanning tools are integrated?**
A: The platform integrates multiple security tools:
- SAST: Semgrep, SonarQube, CodeQL
- SCA: OWASP Dependency-Check, Snyk
- DAST: OWASP ZAP, Burp Suite
- IaC: Checkov, Terraform Security
- Container: Trivy, Clair
- Infrastructure: Cloud security posture management for AWS, Azure, GCP

**Q: How does compliance management work?**
A: Compliance management supports multiple frameworks:
- SOC 2: Security, Availability, Processing Integrity, Confidentiality, Privacy
- ISO 27001: Information Security Management System
- GDPR: General Data Protection Regulation
- HIPAA: Health Insurance Portability and Accountability Act
- PCI DSS: Payment Card Industry Data Security Standard

The system provides automated assessments, evidence collection, policy management, and compliance reporting.

**Q: What is the incident response process?**
A: The incident response process includes:
1. Threat detection and analysis
2. Incident creation and classification
3. Automated playbook execution
4. Team coordination and communication
5. Investigation and containment
6. Resolution and recovery
7. Post-incident analysis and reporting

The system integrates with GLPI for ticketing and provides automated escalation and notification workflows.

### 4. Database and Data Architecture

**Q: What databases are used in the platform?**
A: The platform uses:
- PostgreSQL 15: Primary database with read replicas for scaling
- Redis 7: Caching layer with cluster mode
- Elasticsearch 8: Search engine for logs and analytics
- MinIO/S3: Object storage for reports and artifacts

**Q: What are the main database schemas?**
A: Key schemas include:
- Users table: Authentication and authorization
- Projects table: Application and infrastructure assets
- Security scans table: Scan results and findings
- Compliance frameworks table: Compliance requirements
- Security incidents table: Incident tracking
- Audit logs table: Comprehensive audit trail

**Q: How is data security implemented?**
A: Data security includes:
- Encryption at rest and in transit with AES-256 and TLS 1.3
- Key management with HSM or Cloud KMS
- Data classification (Public, Internal, Confidential, Restricted)
- RBAC and ABAC authorization models
- Comprehensive audit logging

### 5. Deployment and Infrastructure

**Q: How is the platform deployed?**
A: The platform is deployed on Kubernetes with:
- Control plane: 3 nodes for etcd, API server, scheduler, controller
- Worker nodes: 6 nodes with 4 vCPU, 16GB RAM each
- Networking: Calico CNI with network policies
- Storage: CSI drivers with persistent volumes
- Ingress: NGINX Ingress Controller with SSL termination

**Q: What monitoring and observability tools are used?**
A: The monitoring stack includes:
- Prometheus: Metrics collection and alerting
- Grafana: Dashboards and visualization
- Jaeger: Distributed tracing
- OpenTelemetry: Instrumentation and data collection
- Custom alerts and notification channels

**Q: What are the CI/CD pipeline stages?**
A: The CI/CD pipeline includes:
1. Code commit → Automated tests → Security scans
2. Build image → Deploy to staging → Integration tests
3. Manual approval → Deploy to production → Health checks

### 6. Troubleshooting and Common Issues

**Q: How do I troubleshoot database connection issues?**
A: For database connection issues:
1. Check PostgreSQL service status: `kubectl get pods -n devsecops-sentinel | grep postgres`
2. Verify database logs: `kubectl logs postgres-pod-name -n devsecops-sentinel`
3. Check connection pool settings in the application
4. Verify network policies allow database access
5. Check resource limits and pod resource usage
6. Test database connectivity from application pod

**Q: What should I do if the AI chatbot is not responding?**
A: For chatbot issues:
1. Check Ollama server connectivity: `curl http://10.0.0.115:11434/api/tags`
2. Verify WebSocket connection in browser developer tools
3. Check if the correct model is selected and available
4. Review chatbot component logs for errors
5. Test Ollama API directly with curl commands
6. Verify environment variables for Ollama URL

**Q: How do I resolve security scan failures?**
A: For security scan issues:
1. Check scanner service status and logs
2. Verify scanner agent connectivity and permissions
3. Review scan configuration and target accessibility
4. Check for rate limiting or resource constraints
5. Verify authentication tokens and API keys
6. Review scan results for specific error messages

**Q: What are common performance issues and solutions?**
A: Common performance issues:
- High memory usage: Scale pods, check for memory leaks
- Slow API responses: Check database queries, add indexes
- Frontend loading: Implement code splitting, optimize bundles
- Network latency: Use CDN, optimize image sizes
- Database performance: Add read replicas, optimize queries

### 7. API and Integration Details

**Q: What are the main API endpoints?**
A: Key API endpoints include:
- `/api/security/scans` - Security scan management
- `/api/compliance/frameworks` - Compliance frameworks
- `/api/analysis/findings` - Security findings
- `/api/infrastructure/resources` - Resource inventory
- `/api/reports/generate` - Report generation
- `/api/settings/user` - User management

**Q: How does GLPI integration work?**
A: GLPI integration includes:
- Automatic ticket creation for security incidents
- Status synchronization between systems
- Attachment and comment synchronization
- User mapping and authentication
- Custom ticket templates for security incidents
- Integration with incident response workflows

**Q: What external integrations are supported?**
A: Supported integrations:
- Git platforms: GitHub, GitLab, Bitbucket, Azure DevOps
- CI/CD: Jenkins, GitHub Actions, GitLab CI, Azure Pipelines
- Cloud providers: AWS, Azure, GCP
- Security tools: Multiple SAST, DAST, SCA tools
- Monitoring: Prometheus, Grafana, Jaeger
- Communication: Slack, Teams, Email, SMS

### 8. User Guide and Best Practices

**Q: How do I get started with the platform?**
A: Getting started steps:
1. Complete user registration and authentication
2. Configure your first project and connect repositories
3. Set up security scanning schedules and rules
4. Configure compliance frameworks and assessments
5. Set up notifications and alert preferences
6. Explore the dashboard and create custom reports
7. Use the AI chatbot for assistance and guidance

**Q: What are the best practices for security scanning?**
A: Security scanning best practices:
- Scan early and often in the development lifecycle
- Use multiple scanning tools for comprehensive coverage
- Configure custom rules for your specific requirements
- Review and prioritize findings based on risk
- Implement automated remediation where possible
- Track security metrics and trends over time
- Integrate scanning results into ticketing systems

**Q: How do I configure compliance assessments?**
A: Compliance assessment configuration:
1. Select relevant compliance frameworks
2. Map controls to your security requirements
3. Configure assessment schedules and scopes
4. Set up evidence collection processes
5. Configure reporting and notifications
6. Review assessment results and remediation plans
7. Track compliance metrics and progress

### 9. Advanced Features and Customization

**Q: How do I create custom security rules?**
A: Custom security rule creation:
1. Access the Rules Engine in the security section
2. Define rule conditions and logic
3. Set severity levels and response actions
4. Test rules with sample data
5. Deploy rules to production
6. Monitor rule effectiveness and performance
7. Update rules based on feedback and requirements

**Q: How do I customize the dashboard?**
A: Dashboard customization:
1. Select widgets and layout preferences
2. Configure data sources and filters
3. Set up custom alerts and thresholds
4. Create custom reports and visualizations
5. Share dashboards with team members
6. Schedule automated report generation
7. Export data for external analysis

**Q: How do I implement custom integrations?**
A: Custom integration implementation:
1. Use the provided API documentation
2. Generate API keys for authentication
3. Implement webhook handlers for events
4. Configure data mapping and transformation
5. Test integration with sample data
6. Monitor integration performance and errors
7. Document integration procedures and troubleshooting

### 10. Maintenance and Operations

**Q: What are the regular maintenance tasks?**
A: Regular maintenance tasks:
- Update security scanner rules and signatures
- Review and rotate API keys and credentials
- Monitor system performance and resource usage
- Update compliance framework requirements
- Backup and test disaster recovery procedures
- Review and optimize database performance
- Update documentation and training materials

**Q: How do I monitor system health?**
A: System health monitoring:
- Check Kubernetes cluster status and resource usage
- Monitor application metrics and error rates
- Review security scan results and findings
- Track compliance scores and trends
- Monitor external integration connectivity
- Review user activity and system logs
- Set up automated health checks and alerts

**Q: What are the disaster recovery procedures?**
A: Disaster recovery procedures:
1. Assess impact and scope of the incident
2. Communicate with stakeholders and team members
3. Initiate recovery procedures from backups
4. Restore system functionality and data
5. Validate system performance and security
6. Document incident timeline and lessons learned
7. Update procedures and prevent future incidents

---

## Training Instructions

### Model Creation Command
```bash
# Create custom model file (Modelfile)
FROM llama2

# Set system prompt
SYSTEM """You are a DevSecOps Sentinel AI assistant, an expert in the DevSecOps Sentinel platform. You provide accurate, specific information about the platform's architecture, features, troubleshooting procedures, and best practices. Always base your answers on the detailed knowledge you have about the DevSecOps Sentinel system, including its microservices architecture, security scanning capabilities, compliance management, and integration patterns. Be helpful, precise, and provide actionable guidance."""

# Add training data
PARAMETER temperature 0.7
PARAMETER top_p 0.9
PARAMETER stop "<|endoftext|>"

# Create the model
ollama create devsecops-sentinel -f ./Modelfile
```

### Training Data Usage
1. Save this content as `devsecops-training-data.md`
2. Create a Modelfile with the system prompt above
3. Use the training data to fine-tune the model on DevSecOps Sentinel specifics
4. Test the model with platform-specific questions
5. Update the chatbot to use the custom model name "devsecops-sentinel"

### Model Testing Questions
Test the model with these questions:
- "What are the main components of the DevSecOps Sentinel architecture?"
- "How do I troubleshoot database connection issues?"
- "What security scanning tools are integrated?"
- "How does the compliance management work?"
- "What should I do if the AI chatbot is not responding?"

This training data ensures the Ollama model provides accurate, platform-specific assistance rather than generic information.
