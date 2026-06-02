const express=require('express'),cors=require('cors'),{v4:uuidv4}=require('uuid');
const app=express();app.use(cors());app.use(express.json({limit:'10mb'}));
const PORT=4000;

// In-memory stores
const db={
users:[{id:'u-001',email:'emorrison@ascendion.com',name:'Emmanuel Morrison',role:'admin',status:'active',projectId:'t-prod',permissions:['read','write','admin'],lastLogin:'2026-06-01T08:30:00Z',createdAt:'2025-01-15'},{id:'u-002',email:'s.gregory@ascendion.com',name:'Steven Gregory',role:'security-engineer',status:'active',projectId:'t-prod',permissions:['read','write'],lastLogin:'2026-06-01T07:14:00Z',createdAt:'2025-03-10'},{id:'u-003',email:'d.fegans@ascendion.com',name:'David Fegans',role:'developer',status:'active',projectId:'t-stg',permissions:['read','write'],lastLogin:'2026-05-31T18:00:00Z',createdAt:'2025-06-20'},{id:'u-004',email:'t.atanda@ascendion.com',name:'Temitope Atanda',role:'operator',status:'active',projectId:'t-prod',permissions:['read','admin'],lastLogin:'2026-06-01T06:42:00Z',createdAt:'2025-08-01'},{id:'u-005',email:'twajid@ascendion.com',name:'Tasneem Wajid',role:'compliance-officer',status:'active',projectId:'t-eu',permissions:['read'],lastLogin:'2026-05-30T14:00:00Z',createdAt:'2025-09-15'}],
tenants:[{id:'t-prod',name:'Ascendion — Production',plan:'Enterprise',seats:412,region:'us-west-2',health:'Healthy',mrr:5990,status:'active',owner:'u-001',createdAt:'2025-01-01'},{id:'t-eu',name:'Ascendion — EU Tenant',plan:'Enterprise',seats:178,region:'eu-west-1',health:'Degraded',mrr:5990,status:'active',owner:'u-001',createdAt:'2025-02-01'},{id:'t-stg',name:'Ascendion — Staging',plan:'Business',seats:86,region:'us-west-2',health:'Healthy',mrr:1490,status:'active',owner:'u-003',createdAt:'2025-03-01'},{id:'t-orion',name:'Orion Labs',plan:'Enterprise',seats:248,region:'us-east-1',health:'Healthy',mrr:5990,status:'active',owner:'u-002',createdAt:'2025-04-01'},{id:'t-sandbox',name:'Ascendion — Sandbox',plan:'Developer',seats:12,region:'us-east-1',health:'Trial',mrr:0,status:'trial',owner:'u-001',createdAt:'2025-05-01'}],
incidents:[{id:'inc-001',title:'Unauthorized API Access Attempt',severity:'high',status:'open',createdAt:'2026-06-01T08:30:00Z',assignedTo:'u-002',description:'Multiple failed auth attempts from unknown IP',projectId:'t-prod'},{id:'inc-002',title:'Dependency Vulnerability Detected',severity:'medium',status:'acknowledged',createdAt:'2026-06-01T06:15:00Z',assignedTo:'u-003',description:'CVE-2024-3094 in production build image',projectId:'t-prod'},{id:'inc-003',title:'SSL Certificate Expiring Soon',severity:'low',status:'resolved',createdAt:'2026-05-30T14:00:00Z',assignedTo:'u-004',description:'api.ascendion.com cert expires in 7 days',projectId:'t-prod'},{id:'inc-004',title:'Database Connection Timeout',severity:'high',status:'open',createdAt:'2026-06-01T09:30:00Z',assignedTo:'u-004',description:'Observability DB intermittent timeouts',projectId:'t-eu'}],
scans:[{id:'scan-001',name:'Frontend Code Scan',status:'completed',findings:12,severity:'medium',date:'2026-06-01T02:00:00Z',projectId:'t-prod',type:'SAST',duration:'3m 41s'},{id:'scan-002',name:'Backend API Scan',status:'completed',findings:3,severity:'high',date:'2026-06-01T02:15:00Z',projectId:'t-prod',type:'SAST',duration:'2m 12s'},{id:'scan-003',name:'Container Image Scan',status:'running',findings:0,severity:'info',date:'2026-06-01T02:30:00Z',projectId:'t-prod',type:'Container',duration:'—'},{id:'scan-004',name:'IaC Compliance Scan',status:'failed',findings:4,severity:'medium',date:'2026-05-31T02:00:00Z',projectId:'t-stg',type:'IaC',duration:'48s'}],
findings:[{id:'f-001',scanId:'scan-001',file:'src/auth.tsx',line:42,severity:'high',category:'Secrets',ruleId:'SEC-001',message:'Hardcoded API key',tool:'semgrep',canAutoFix:true,fixSuggestion:'Use env vars'},{id:'f-002',scanId:'scan-001',file:'src/api.ts',line:18,severity:'medium',category:'XSS',ruleId:'SEC-042',message:'Unsanitized input',tool:'eslint',canAutoFix:false},{id:'f-003',scanId:'scan-002',file:'routes/users.js',line:87,severity:'critical',category:'Injection',ruleId:'SEC-007',message:'SQL injection',tool:'bandit',canAutoFix:true,fixSuggestion:'Use parameterized queries'}],
rules:[{id:'rule-001',name:'SOC 2 Type II - Access Controls',status:'active',compliance:98,framework:'SOC 2',description:'Logical and physical access controls',projectId:'t-prod',loaded:true},{id:'rule-002',name:'ISO 27001 - Risk Assessment',status:'active',compliance:94,framework:'ISO 27001',description:'InfoSec risk assessment process',projectId:'t-prod',loaded:true},{id:'rule-003',name:'GDPR - Data Protection',status:'active',compliance:100,framework:'GDPR',description:'Personal data processing',projectId:'t-eu',loaded:true},{id:'rule-004',name:'HIPAA - PHI Security',status:'active',compliance:91,framework:'HIPAA',description:'PHI safeguards',projectId:'t-prod',loaded:false},{id:'rule-005',name:'PCI DSS - Payment Security',status:'active',compliance:87,framework:'PCI DSS',description:'Payment card security',projectId:'t-prod',loaded:true}],
notifications:[{id:'notif-001',title:'Security Alert',message:'New vulnerability in dependency',severity:'high',read:false,timestamp:'2026-06-01T09:00:00Z',projectId:'t-prod'},{id:'notif-002',title:'Compliance Update',message:'SOC 2 audit completed',severity:'info',read:false,timestamp:'2026-06-01T07:30:00Z',projectId:'t-prod'},{id:'notif-003',title:'System Maintenance',message:'Maintenance at 02:00 UTC',severity:'warning',read:true,timestamp:'2026-05-31T18:00:00Z',projectId:'t-prod'},{id:'notif-004',title:'Scan Complete',message:'Weekly scan: 0 critical',severity:'info',read:true,timestamp:'2026-05-31T02:00:00Z',projectId:'t-prod'}],
apiKeys:[{id:'key-001',name:'Production Ingest',projectId:'t-prod',key:'dss_prod_****_a3f9',active:true,createdAt:'2026-01-01',lastUsedAt:'2026-06-01T10:00:00Z'},{id:'key-002',name:'Staging Ingest',projectId:'t-stg',key:'dss_stg_****_b7e2',active:true,createdAt:'2026-02-01',lastUsedAt:'2026-05-31T22:00:00Z'},{id:'key-003',name:'Old CI Key',projectId:'t-prod',key:'dss_prod_****_c1d4',active:false,createdAt:'2025-06-01',lastUsedAt:'2025-12-01T00:00:00Z'}],
auditLog:[{id:'audit-001',time:'2026-06-01T10:00:00Z',actor:'operator@sentinel',action:'Impersonated',target:'Ascendion — Production',tenantId:'t-prod',ip:'10.0.0.100'},{id:'audit-002',time:'2026-06-01T07:14:00Z',actor:'Steven Gregory',action:'Updated policy',target:'POL-002 Block public S3',tenantId:'t-prod',ip:'10.0.0.101'},{id:'audit-003',time:'2026-06-01T06:58:00Z',actor:'system',action:'Auto-rotated secret',target:'stripe-webhook-secret',tenantId:'t-prod',ip:'127.0.0.1'},{id:'audit-004',time:'2026-06-01T06:42:00Z',actor:'Tasneem Wajid',action:'Created user',target:'twajid@ascendion.com',tenantId:'t-eu',ip:'10.0.0.102'},{id:'audit-005',time:'2026-06-01T05:00:00Z',actor:'David Fegans',action:'Triggered scan',target:'scan-003',tenantId:'t-prod',ip:'10.0.0.103'}],
logs:[{timestamp:'2026-06-01T10:00:00Z',level:'INFO',message:'User login successful',service:'auth-service',traceId:'trace-001'},{timestamp:'2026-06-01T09:45:00Z',level:'WARN',message:'High latency on /api/v1/scans',service:'api-gateway',traceId:'trace-002'},{timestamp:'2026-06-01T09:30:00Z',level:'ERROR',message:'DB connection timeout',service:'observability-service',traceId:'trace-003'},{timestamp:'2026-06-01T09:15:00Z',level:'INFO',message:'Scheduled scan started',service:'security-analyzer',traceId:'trace-004'},{timestamp:'2026-06-01T09:00:00Z',level:'INFO',message:'Notification sent: Security Alert',service:'notifier',traceId:'trace-005'}],
metrics:[{timestamp:'2026-06-01T10:00:00Z',name:'requests_per_sec',value:12400,labels:{service:'api-gateway',region:'us-west-2'}},{timestamp:'2026-06-01T10:00:00Z',name:'error_rate',value:0.02,labels:{service:'api-gateway',region:'us-west-2'}},{timestamp:'2026-06-01T10:00:00Z',name:'cpu_usage',value:64,labels:{service:'security-analyzer',region:'us-west-2'}},{timestamp:'2026-06-01T10:00:00Z',name:'memory_usage',value:73,labels:{service:'observability-collector',region:'eu-west-1'}}],
traces:[{traceId:'trace-001',spanId:'span-001',service:'auth-service',operation:'POST /login',duration:45,status:'OK',timestamp:'2026-06-01T10:00:00Z'},{traceId:'trace-002',spanId:'span-002',service:'api-gateway',operation:'GET /scans',duration:1200,status:'ERROR',timestamp:'2026-06-01T09:45:00Z'},{traceId:'trace-003',spanId:'span-003',service:'observability-service',operation:'DB Query',duration:5000,status:'ERROR',timestamp:'2026-06-01T09:30:00Z'}],
flags:[{name:'ai.copilot.streaming',dev:true,staging:true,prod:true,description:'Enable AI streaming responses'},{name:'billing.annual-discount',dev:true,staging:true,prod:false,description:'Show annual pricing discount'},{name:'rbac.custom-roles',dev:true,staging:true,prod:true,description:'Allow custom role definitions'},{name:'policies.deploy-if-not-exists',dev:true,staging:false,prod:false,description:'Auto-deploy missing policies'},{name:'observability.opentelemetry-v2',dev:true,staging:true,prod:false,description:'Use OTel v2 protocol'}],
};

// Generic CRUD helpers
const list=(arr,filterFn)=>{let d=arr;if(filterFn)d=d.filter(filterFn);return{success:true,count:d.length,data:d}};
const getOne=(arr,idField,id)=>{const item=arr.find(x=>x[idField]===id);return item?{success:true,[idField.replace('Id','')]:item}:{error:'Not Found'}};
const create=(arr,item)=>{arr.push(item);return{success:true,data:item}};
const update=(arr,idField,id,patch)=>{const idx=arr.findIndex(x=>x[idField]===id);if(idx===-1)return{error:'Not Found'};Object.assign(arr[idx],patch);return{success:true,data:arr[idx]}};
const remove=(arr,idField,id)=>{const idx=arr.findIndex(x=>x[idField]===id);if(idx===-1)return{error:'Not Found'};arr.splice(idx,1);return{success:true}};

// ===== HEALTH =====
app.get('/health',(q,r)=>r.json({status:'healthy',service:'api-gateway',version:'1.0.0',timestamp:new Date().toISOString(),services:{ingest:'connected',security:'connected',observability:'connected',rules:'connected',notifier:'connected'}}));

// ===== AUTH =====
app.post('/api/auth/login',(q,r)=>{const u=db.users.find(x=>x.email===q.body.email);if(!u)return r.status(401).json({error:'Unauthorized'});r.json({success:true,token:'jwt-'+uuidv4(),user:{id:u.id,email:u.email,name:u.name,role:u.role,permissions:u.permissions}})});
app.post('/api/auth/register',(q,r)=>{const{b}=q.body;if(!b.email||!b.name)return r.status(400).json({error:'Bad Request'});const nu={id:'u-'+uuidv4().slice(0,4),...b,status:'active',projectId:b.projectId||'t-prod',permissions:b.permissions||['read'],lastLogin:null,createdAt:new Date().toISOString()};db.users.push(nu);r.status(201).json({success:true,user:nu})});

// ===== USERS =====
app.get('/api/v1/users',(q,r)=>{let d=db.users;if(q.query.projectId)d=d.filter(x=>x.projectId===q.query.projectId);if(q.query.role)d=d.filter(x=>x.role===q.query.role);if(q.query.search)d=d.filter(x=>x.email.includes(q.query.search)||x.name.includes(q.query.search));r.json(list(d))});
app.post('/api/v1/users',(q,r)=>{const{b}=q;if(!b.email||!b.name||!b.role)return r.status(400).json({error:'Bad Request'});r.status(201).json(create(db.users,{id:'u-'+uuidv4().slice(0,4),...b,status:'active',projectId:b.projectId||'t-prod',permissions:b.permissions||['read'],lastLogin:null,createdAt:new Date().toISOString()}))});
app.get('/api/v1/users/:userId',(q,r)=>r.json(getOne(db.users,'id',q.params.userId)));
app.put('/api/v1/users/:userId',(q,r)=>r.json(update(db.users,'id',q.params.userId,q.body)));
app.delete('/api/v1/users/:userId',(q,r)=>r.json(remove(db.users,'id',q.params.userId)));

// ===== TENANTS =====
app.get('/api/v1/tenants',(q,r)=>r.json(list(db.tenants)));
app.post('/api/v1/tenants',(q,r)=>{const{b}=q;if(!b.name||!b.plan)return r.status(400).json({error:'Bad Request'});r.status(201).json(create(db.tenants,{id:'t-'+uuidv4().slice(0,4),...b,seats:b.seats||0,health:'Healthy',mrr:b.plan==='Enterprise'?5990:b.plan==='Business'?1490:0,status:'active',owner:b.owner||'u-001',createdAt:new Date().toISOString()}))});
app.get('/api/v1/tenants/:tenantId',(q,r)=>r.json(getOne(db.tenants,'id',q.params.tenantId)));
app.put('/api/v1/tenants/:tenantId',(q,r)=>r.json(update(db.tenants,'id',q.params.tenantId,q.body)));
app.delete('/api/v1/tenants/:tenantId',(q,r)=>r.json(remove(db.tenants,'id',q.params.tenantId)));

// ===== INCIDENTS =====
app.get('/api/v1/incidents',(q,r)=>{let d=db.incidents;if(q.query.projectId)d=d.filter(x=>x.projectId===q.query.projectId);if(q.query.status)d=d.filter(x=>x.status===q.query.status);r.json({success:true,count:d.length,incidents:d.slice(0,parseInt(q.query.limit||100))})});
app.post('/api/v1/incidents',(q,r)=>{const{b}=q;const ni={id:'inc-'+uuidv4().slice(0,3),title:b.title,severity:b.severity,status:'open',createdAt:new Date().toISOString(),assignedTo:b.assignedTo||null,description:b.description,projectId:b.projectId};db.incidents.push(ni);r.status(201).json({success:true,incident:ni})});
app.get('/api/v1/incidents/:incidentId',(q,r)=>{const i=db.incidents.find(x=>x.id===q.params.incidentId);r.json(i?{success:true,incident:i}:{error:'Not Found'})});
app.patch('/api/v1/incidents/:incidentId/status',(q,r)=>{const i=db.incidents.find(x=>x.id===q.params.incidentId);if(!i)return r.status(404).json({error:'Not Found'});const{s}=q.body;if(!['open','acknowledged','resolved'].includes(s))return r.status(400).json({error:'Bad Request'});i.status=s;if(q.body.resolvedBy)i.resolvedBy=q.body.resolvedBy;r.json({success:true,incident:i})});

// ===== SCANS =====
app.get('/api/v1/scans',(q,r)=>{let d=db.scans;if(q.query.projectId)d=d.filter(x=>x.projectId===q.query.projectId);if(q.query.status)d=d.filter(x=>x.status===q.query.status);r.json({success:true,count:d.length,scans:d})});
app.post('/api/v1/scans',(q,r)=>{const{b}=q;const ns={id:'scan-'+uuidv4().slice(0,3),name:b.name,status:'queued',findings:0,severity:'info',date:new Date().toISOString(),projectId:b.projectId,type:b.type||'SAST',duration:'—'};db.scans.push(ns);r.status(201).json({success:true,scan:ns})});
app.get('/api/v1/scans/:scanId',(q,r)=>{const s=db.scans.find(x=>x.id===q.params.scanId);if(!s)return r.status(404).json({error:'Not Found'});r.json({...s,findings:db.findings.filter(f=>f.scanId===s.id)})});
app.post('/api/v1/scans/:scanId/fix/:findingId',(q,r)=>{const f=db.findings.find(x=>x.id===q.params.findingId&&x.scanId===q.params.scanId);if(!f)return r.status(404).json({error:'Not Found'});if(!f.canAutoFix)return r.status(400).json({error:'Cannot auto-fix'});f.fixed=true;r.json({success:true,finding:f,applied:q.body.applyFix||false})});
app.get('/api/v1/analyzers',(q,r)=>r.json({analyzers:['semgrep','eslint','bandit','astgrep','trivy'],supportedLanguages:['javascript','typescript','python','java','cpp','c','go','ruby','php']}));

// ===== RULES =====
app.get('/api/v1/rules',(q,r)=>{let d=db.rules;if(q.query.projectId)d=d.filter(x=>x.projectId===q.query.projectId);r.json({success:true,count:d.length,rules:d})});
app.post('/api/v1/rules',(q,r)=>{const{b}=q;const nr={id:'rule-'+uuidv4().slice(0,3),name:b.name,status:'active',compliance:0,framework:b.framework,description:b.description,projectId:b.projectId||'t-prod',loaded:false};db.rules.push(nr);r.status(201).json({success:true,rule:nr})});
app.get('/api/v1/rules/:ruleId',(q,r)=>r.json(getOne(db.rules,'id',q.params.ruleId)));
app.put('/api/v1/rules/:ruleId',(q,r)=>r.json(update(db.rules,'id',q.params.ruleId,q.body)));
app.delete('/api/v1/rules/:ruleId',(q,r)=>r.json(remove(db.rules,'id',q.params.ruleId)));
app.post('/api/v1/rules/:ruleId/load',(q,r)=>{const rule=db.rules.find(x=>x.id===q.params.ruleId);if(!rule)return r.status(404).json({error:'Not Found'});rule.loaded=true;r.json({success:true,rule})});
app.post('/api/v1/rules/:ruleId/unload',(q,r)=>{const rule=db.rules.find(x=>x.id===q.params.ruleId);if(!rule)return r.status(404).json({error:'Not Found'});rule.loaded=false;r.json({success:true,rule})});
app.post('/api/v1/rules/:ruleId/evaluate',(q,r)=>{const rule=db.rules.find(x=>x.id===q.params.ruleId);if(!rule)return r.status(404).json({error:'Not Found'});r.json({success:true,message:'Rule evaluation triggered',rule})});

// ===== NOTIFICATIONS =====
app.get('/api/v1/notifications',(q,r)=>{let d=db.notifications;if(q.query.projectId)d=d.filter(x=>x.projectId===q.query.projectId);r.json({success:true,count:d.length,notifications:d.slice(0,parseInt(q.query.limit||100))})});
app.post('/api/v1/notify',(q,r)=>{const{b}=q;const n={id:'notif-'+uuidv4().slice(0,3),title:b.title,message:b.message,severity:b.severity||'info',read:false,timestamp:new Date().toISOString(),projectId:b.projectId||'t-prod'};db.notifications.push(n);r.status(201).json({success:true,notification:n})});
app.post('/api/v1/notifications/:notifId/read',(q,r)=>{const n=db.notifications.find(x=>x.id===q.params.notifId);if(!n)return r.status(404).json({error:'Not Found'});n.read=true;r.json({success:true,notification:n})});
app.delete('/api/v1/notifications/:notifId',(q,r)=>{const idx=db.notifications.findIndex(x=>x.id===q.params.notifId);if(idx===-1)return r.status(404).json({error:'Not Found'});db.notifications.splice(idx,1);r.json({success:true})});

// ===== API KEYS =====
app.get('/api/v1/api-keys',(q,r)=>{let d=db.apiKeys;if(q.query.projectId)d=d.filter(x=>x.projectId===q.query.projectId);r.json({success:true,count:d.length,apiKeys:d})});
app.post('/api/v1/api-keys',(q,r)=>{const{b}=q;const nk={id:'key-'+uuidv4().slice(0,3),name:b.name,projectId:b.projectId||'t-prod',key:'dss_'+(b.projectId||'t-prod')+'_****_'+Math.random().toString(36).slice(2,6),active:true,createdAt:new Date().toISOString(),lastUsedAt:null};db.apiKeys.push(nk);r.status(201).json({success:true,apiKey:nk})});
app.delete('/api/v1/api-keys/:apiKeyId',(q,r)=>{const k=db.apiKeys.find(x=>x.id===q.params.apiKeyId);if(!k)return r.status(404).json({error:'Not Found'});k.active=false;r.json({success:true})});

// ===== OBSERVABILITY =====
app.get('/api/v1/metrics/:projectId',(q,r)=>{const{query,timeRange='1h'}=q.query;if(query)return r.json({projectId:q.params.projectId,timeRange,query,results:db.metrics});r.json({projectId:q.params.projectId,timeRange,summary:{securityScore:94,complianceScore:87,infrastructureScore:91,codeQualityScore:88,activeAlerts:3,openIncidents:db.incidents.filter(i=>i.status==='open').length,totalScans:db.scans.length,failedScans:db.scans.filter(s=>s.status==='failed').length}})});
app.post('/api/v1/metrics',(q,r)=>{const{b}=q;if(!b.projectId||!Array.isArray(b.metrics))return r.status(400).json({error:'Bad Request'});db.metrics.push(...b.metrics.map(m=>({...m,timestamp:new Date().toISOString()})));r.status(201).json({success:true,ingested:b.metrics.length})});
app.get('/api/v1/logs/:projectId',(q,r)=>{let d=db.logs;if(q.query.query)d=d.filter(l=>l.message.toLowerCase().includes(q.query.query.toLowerCase()));r.json({projectId:q.params.projectId,timeRange:q.query.timeRange||'1h',logs:d})});
app.post('/api/v1/logs',(q,r)=>{const{b}=q;if(!b.projectId||!Array.isArray(b.logs))return r.status(400).json({error:'Bad Request'});db.logs.push(...b.logs.map(l=>({...l,timestamp:new Date().toISOString()})));r.status(201).json({success:true,ingested:b.logs.length})});
app.get('/api/v1/traces/:projectId',(q,r)=>{let d=db.traces;if(q.query.query)d=d.filter(t=>t.service.includes(q.query.query)||t.operation.includes(q.query.query));r.json({projectId:q.params.projectId,timeRange:q.query.timeRange||'1h',traces:d})});
app.post('/api/v1/traces',(q,r)=>{const{b}=q;if(!b.projectId||!Array.isArray(b.traces))return r.status(400).json({error:'Bad Request'});db.traces.push(...b.traces.map(t=>({...t,timestamp:new Date().toISOString()})));r.status(201).json({success:true,ingested:b.traces.length})});
app.post('/api/v1/batch',(q,r)=>{const{b}=q;const results={traces:0,metrics:0,logs:0};if(b.traces){db.traces.push(...b.traces);results.traces=b.traces.length}if(b.metrics){db.metrics.push(...b.metrics);results.metrics=b.metrics.length}if(b.logs){db.logs.push(...b.logs);results.logs=b.logs.length}r.json({success:true,results})});

// ===== AUDIT LOG =====
app.get('/api/v1/audit-log',(q,r)=>{let d=db.auditLog;if(q.query.tenantId)d=d.filter(x=>x.tenantId===q.query.tenantId);if(q.query.actor)d=d.filter(x=>x.actor.toLowerCase().includes(q.query.actor.toLowerCase()));r.json({success:true,count:d.length,entries:d})});

// ===== FEATURE FLAGS =====
app.get('/api/v1/flags',(q,r)=>r.json({success:true,count:db.flags.length,flags:db.flags}));
app.put('/api/v1/flags/:flagName',(q,r)=>{const f=db.flags.find(x=>x.name===q.params.flagName);if(!f)return r.status(404).json({error:'Not Found'});Object.assign(f,q.body);r.json({success:true,flag:f})});

// ===== ADMIN PLATFORM =====
app.get('/api/v1/admin/platform',(q,r)=>r.json({tenants:db.tenants,regions:[{code:'us-west-2',status:'Healthy',load:64,latency:'84ms',incidents:0},{code:'us-east-1',status:'Healthy',load:51,latency:'92ms',incidents:0},{code:'eu-west-1',status:'Degraded',load:73,latency:'121ms',incidents:1}],kpis:{activeTenants:db.tenants.length,activeSeats:'9,841',requestsPerSec:'12.4k',openIncidents:db.incidents.filter(i=>i.status==='open').length}}));

// ===== ANALYSIS (file upload mock) =====
app.post('/api/v1/analyze/files',(q,r)=>{const scanId='scan-'+uuidv4().slice(0,3);r.json({success:true,scanId,status:'completed',totalFiles:q.body.files?.length||0,totalFindings:0,results:[]})});

// ===== SUPPORT / GLPI TICKETING =====
app.post('/api/v1/support/ticket',async(q,r)=>{
  const{name,email,subject,message,type=1,urgency=3}=q.body;
  if(!subject||!message)return r.status(400).json({error:'Subject and message required'});
  try{
    const initRes=await fetch('http://10.0.0.175:8080/apirest.php/initSession',{
      headers:{
        'Authorization':'user_token nY9GQCIIG9dTUT57jcbFm4E8WqhgO5mOtkDQ41RO',
        'App-Token':'UrahJhUjU64rhUZUeRNhEz0sllwWJNRkT7iptkCR'
      }
    });
    if(!initRes.ok)throw new Error('GLPI init failed: '+initRes.status);
    const{session_token}=await initRes.json();
    const ticketRes=await fetch('http://10.0.0.175:8080/apirest.php/Ticket',{
      method:'POST',
      headers:{
        'Session-Token':session_token,
        'App-Token':'UrahJhUjU64rhUZUeRNhEz0sllwWJNRkT7iptkCR',
        'Content-Type':'application/json'
      },
      body:JSON.stringify({
        input:{
          name:subject,
          content:`<p><strong>From:</strong> ${name||'Anonymous'} &lt;${email||'N/A'}&gt;</p><p>${String(message).replace(/\n/g,'<br/>')}</p>`,
          type:parseInt(type)||1,
          urgency:parseInt(urgency)||3,
          requesttypes_id:7
        }
      })
    });
    if(!ticketRes.ok){const errText=await ticketRes.text();throw new Error('GLPI ticket failed: '+ticketRes.status+' '+errText);}
    const ticketData=await ticketRes.json();
    r.json({success:true,ticketId:ticketData.id,message:'Ticket created successfully'});
  }catch(err){console.error('Support ticket error:',err);r.status(500).json({success:false,error:err.message});}
});

app.listen(PORT,'0.0.0.0',()=>console.log(`DevSecOps API Gateway running on http://0.0.0.0:${PORT}`));
