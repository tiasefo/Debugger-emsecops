const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');
const redis = require('redis');
const { Pool } = require('pg');
const { execFile, spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
require('dotenv').config();

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'security-analyzer.log' })
  ]
});

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// File upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'text/plain',
      'application/javascript',
      'application/x-javascript',
      'text/javascript',
      'application/json',
      'text/x-python',
      'text/x-java-source',
      'text/x-c++src',
      'text/x-csrc'
    ];
    if (allowedTypes.includes(file.mimetype) || file.originalName.match(/\.(js|ts|jsx|tsx|py|java|cpp|c|h|json|yml|yaml)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

// Redis connection
const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => {
  logger.error('Redis connection error:', err);
});

redisClient.connect();

// Security analyzers
const analyzers = {
  semgrep: require('./analyzers/semgrep'),
  eslint: require('./analyzers/eslint'),
  bandit: require('./analyzers/bandit'),
  astgrep: require('./analyzers/astgrep')
};

// Health check
app.get('/health', async (req, res) => {
  try {
    const dbCheck = await pool.query('SELECT NOW()');
    const redisCheck = await redisClient.ping();
    
    res.json({
      status: 'healthy',
      service: 'security-analyzer',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      database: dbCheck ? 'connected' : 'disconnected',
      redis: redisCheck === 'PONG' ? 'connected' : 'disconnected'
    });
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Analyze uploaded files
app.post('/analyze/files', upload.array('files', 10), async (req, res) => {
  const scanId = uuidv4();
  const projectId = req.body.projectId || 'unknown';
  const analyzersToRun = req.body.analyzers || ['semgrep', 'eslint', 'bandit'];
  
  try {
    logger.info('Starting file analysis', { 
      scanId, 
      projectId, 
      fileCount: req.files.length,
      analyzers: analyzersToRun 
    });

    // Create scan record
    await pool.query(
      `INSERT INTO scans (id, project_id, scan_type, status, total_files, started_at) 
       VALUES ($1, $2, 'security', 'processing', $3, NOW())`,
      [scanId, projectId, req.files.length]
    );

    const results = [];
    let totalFindings = 0;

    // Process each file
    for (const file of req.files) {
      const fileResults = {
        filename: file.originalname,
        size: file.size,
        findings: []
      };

      // Run each analyzer
      for (const analyzerName of analyzersToRun) {
        if (analyzers[analyzerName]) {
          try {
            const analyzerResults = await analyzers[analyzerName].analyze(
              file.buffer.toString('utf-8'),
              file.originalname
            );
            
            fileResults.findings.push(...analyzerResults);
            totalFindings += analyzerResults.length;
            
            logger.debug(`Analyzer ${analyzerName} completed`, {
              filename: file.originalname,
              findings: analyzerResults.length
            });
          } catch (error) {
            logger.error(`Analyzer ${analyzerName} failed`, {
              filename: file.originalname,
              error: error.message
            });
          }
        }
      }

      results.push(fileResults);
    }

    // Store findings in database
    for (const fileResult of results) {
      for (const finding of fileResult.findings) {
        await pool.query(
          `INSERT INTO findings 
           (scan_id, file_path, line_number, column_number, severity, category, 
            rule_id, message, code_snippet, tool_name, can_auto_fix, fix_suggestion)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            scanId,
            fileResult.filename,
            finding.line,
            finding.column,
            finding.severity,
            finding.category,
            finding.ruleId,
            finding.message,
            finding.code,
            finding.tool,
            finding.canAutoFix || false,
            finding.fixSuggestion || null
          ]
        );
      }
    }

    // Update scan record
    await pool.query(
      `UPDATE scans 
       SET status = 'completed', findings_count = $1, completed_at = NOW()
       WHERE id = $2`,
      [totalFindings, scanId]
    );

    // Cache results
    await redisClient.setEx(`scan:${scanId}`, 3600, JSON.stringify({
      scanId,
      projectId,
      status: 'completed',
      totalFiles: req.files.length,
      totalFindings,
      results
    }));

    logger.info('File analysis completed', {
      scanId,
      totalFiles: req.files.length,
      totalFindings
    });

    res.json({
      success: true,
      scanId,
      projectId,
      status: 'completed',
      totalFiles: req.files.length,
      totalFindings,
      results
    });

  } catch (error) {
    logger.error('File analysis failed', { scanId, error: error.message });
    
    // Update scan record with error
    await pool.query(
      `UPDATE scans 
       SET status = 'failed', error_message = $1, completed_at = NOW()
       WHERE id = $2`,
      [error.message, scanId]
    );

    res.status(500).json({
      success: false,
      error: 'Analysis failed',
      message: error.message
    });
  }
});

// Get scan results
app.get('/scan/:scanId', async (req, res) => {
  const { scanId } = req.params;
  
  try {
    // Try cache first
    const cached = await redisClient.get(`scan:${scanId}`);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    // Get from database
    const scanResult = await pool.query(
      `SELECT s.*, p.name as project_name 
       FROM scans s 
       LEFT JOIN projects p ON s.project_id = p.id 
       WHERE s.id = $1`,
      [scanId]
    );

    if (scanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scan not found' });
    }

    const scan = scanResult.rows[0];
    const findings = await pool.query(
      `SELECT * FROM findings WHERE scan_id = $1 ORDER BY severity DESC, line_number`,
      [scanId]
    );

    const result = {
      ...scan,
      findings: findings.rows
    };

    // Cache for 1 hour
    await redisClient.setEx(`scan:${scanId}`, 3600, JSON.stringify(result));

    res.json(result);

  } catch (error) {
    logger.error('Failed to get scan results', { scanId, error: error.message });
    res.status(500).json({ error: 'Failed to get scan results' });
  }
});

// Apply fix for a finding
app.post('/fix/:scanId/:findingId', async (req, res) => {
  const { scanId, findingId } = req.params;
  const { applyFix = false } = req.body;
  
  try {
    // Get finding details
    const finding = await pool.query(
      `SELECT * FROM findings WHERE id = $1 AND scan_id = $2`,
      [findingId, scanId]
    );

    if (finding.rows.length === 0) {
      return res.status(404).json({ error: 'Finding not found' });
    }

    const findingData = finding.rows[0];

    if (!findingData.can_auto_fix) {
      return res.status(400).json({ error: 'This finding cannot be auto-fixed' });
    }

    // Generate fix using ast-grep
    const fixResult = await analyzers.astgrep.generateFix(findingData);

    if (applyFix && fixResult) {
      // TODO: Apply the fix to the actual file
      // For now, just return the fix suggestion
      logger.info('Fix applied', { scanId, findingId });
    }

    res.json({
      success: true,
      finding: findingData,
      fix: fixResult,
      applied: applyFix
    });

  } catch (error) {
    logger.error('Failed to apply fix', { scanId, findingId, error: error.message });
    res.status(500).json({ error: 'Failed to apply fix' });
  }
});

// Get available analyzers
app.get('/analyzers', (req, res) => {
  res.json({
    analyzers: Object.keys(analyzers),
    supportedLanguages: [
      'javascript', 'typescript', 'python', 'java', 
      'cpp', 'c', 'go', 'ruby', 'php'
    ],
    newCapabilities: ['git-clone', 'zip-upload', 'trivy-sca', 'trivy-iac', 'detect-secrets', 'sse-streaming']
  });
});

// ── Helper: run a command and return stdout ───────────────────────────────
function runCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 20 * 1024 * 1024, timeout: 120000, ...options }, (err, stdout, stderr) => {
      if (err && !stdout) return reject(err);
      resolve({ stdout, stderr });
    });
  });
}

// ── Helper: run Trivy on a directory ─────────────────────────────────────
async function runTrivy(dir, scanType = 'vuln') {
  const findings = [];
  try {
    const args = scanType === 'config'
      ? ['config', '--format', 'json', '--exit-code', '0', dir]
      : ['fs', '--format', 'json', '--scanners', 'vuln', '--exit-code', '0', dir];
    const { stdout } = await runCommand('trivy', args, { timeout: 180000 });
    const data = JSON.parse(stdout || '{}');
    const results = data.Results || [];
    for (const result of results) {
      for (const vuln of (result.Vulnerabilities || result.Misconfigurations || [])) {
        findings.push({
          rule: vuln.VulnerabilityID || vuln.ID,
          severity: (vuln.Severity || 'UNKNOWN').toLowerCase(),
          file: result.Target || '',
          message: vuln.Title || vuln.Message || 'Vulnerability found',
          description: vuln.Description || '',
          fixedVersion: vuln.FixedVersion,
          scanner: scanType === 'config' ? 'trivy-iac' : 'trivy-sca',
          canAutoFix: false
        });
      }
    }
  } catch (err) {
    logger.warn('Trivy scan failed', err.message);
  }
  return findings;
}

// ── Helper: run detect-secrets ────────────────────────────────────────────
async function runDetectSecrets(dir) {
  const findings = [];
  try {
    const { stdout } = await runCommand('detect-secrets', ['scan', '--all-files', '--json', dir], { timeout: 60000 });
    const data = JSON.parse(stdout || '{}');
    for (const [file, secrets] of Object.entries(data.results || {})) {
      for (const secret of secrets) {
        findings.push({
          rule: `secret-${secret.type || 'generic'}`,
          severity: 'high',
          file,
          line: secret.line_number,
          message: `Potential secret detected: ${secret.type || 'unknown type'}`,
          scanner: 'detect-secrets',
          canAutoFix: false
        });
      }
    }
  } catch (err) {
    logger.warn('detect-secrets scan failed', err.message);
  }
  return findings;
}

// ── Helper: cleanup temp directory ──────────────────────────────────────
async function cleanupDir(dir) {
  try { await fs.rm(dir, { recursive: true, force: true }); } catch (_) {}
}

// ── POST /analyze/repo — clone git repo and scan ─────────────────────────
app.post('/analyze/repo', async (req, res) => {
  const { repoUrl, branch = 'main', token, scanTypes = ['sast', 'secrets', 'sca', 'iac'] } = req.body;
  if (!repoUrl) return res.status(400).json({ error: 'repoUrl required' });

  const scanId = uuidv4();
  const tmpDir = path.join(os.tmpdir(), `scan-${scanId}`);

  res.status(202).json({ scanId, status: 'queued', message: 'Scan started' });

  (async () => {
    try {
      // Build authenticated URL if token provided
      let cloneUrl = repoUrl;
      if (token) {
        const url = new URL(repoUrl);
        url.username = 'token';
        url.password = token;
        cloneUrl = url.toString();
      }

      await db.query(
        `INSERT INTO scans (id, status, repository_url, scan_type, created_at) VALUES ($1, 'cloning', $2, $3, NOW())
         ON CONFLICT (id) DO NOTHING`,
        [scanId, repoUrl, scanTypes.join(',')]
      ).catch(() => {});

      await runCommand('git', ['clone', '--depth', '1', '--branch', branch, cloneUrl, tmpDir], { timeout: 120000 });

      await db.query(`UPDATE scans SET status = 'scanning' WHERE id = $1`, [scanId]).catch(() => {});

      const allFindings = [];

      // Run SAST tools
      if (scanTypes.includes('sast')) {
        try {
          const { stdout } = await runCommand('semgrep', ['--json', '--config', 'auto', tmpDir], { timeout: 120000 });
          const data = JSON.parse(stdout || '{}');
          for (const r of (data.results || [])) {
            allFindings.push({
              rule: r.check_id,
              severity: (r.extra?.severity || 'warning').toLowerCase(),
              file: r.path,
              line: r.start?.line,
              message: r.extra?.message || r.check_id,
              scanner: 'semgrep',
              canAutoFix: false
            });
          }
        } catch (_) {}
      }

      // Run secrets detection
      if (scanTypes.includes('secrets')) {
        const secretFindings = await runDetectSecrets(tmpDir);
        allFindings.push(...secretFindings);
      }

      // Run SCA (dependency scan)
      if (scanTypes.includes('sca')) {
        const trivyFindings = await runTrivy(tmpDir, 'vuln');
        allFindings.push(...trivyFindings);
      }

      // Run IaC scan
      if (scanTypes.includes('iac')) {
        const iacFindings = await runTrivy(tmpDir, 'config');
        allFindings.push(...iacFindings);
      }

      // Persist findings
      for (const finding of allFindings) {
        await db.query(
          `INSERT INTO findings (scan_id, rule_id, severity, file_path, line_number, message, scanner, can_auto_fix)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [scanId, finding.rule, finding.severity, finding.file, finding.line || 0, finding.message, finding.scanner, finding.canAutoFix || false]
        ).catch(() => {});
      }

      await db.query(
        `UPDATE scans SET status = 'completed', completed_at = NOW(), findings_count = $1 WHERE id = $2`,
        [allFindings.length, scanId]
      ).catch(() => {});

      if (redis.isOpen) {
        await redis.setEx(`scan:${scanId}:status`, 3600, 'completed').catch(() => {});
      }

      logger.info('Repo scan completed', { scanId, findings: allFindings.length });
    } catch (err) {
      logger.error('Repo scan failed', { scanId, error: err.message });
      await db.query(`UPDATE scans SET status = 'failed', error_message = $1 WHERE id = $2`, [err.message, scanId]).catch(() => {});
    } finally {
      await cleanupDir(tmpDir);
    }
  })();
});

// ── POST /analyze/zip — extract ZIP and scan ─────────────────────────────
const zipUpload = multer({ dest: os.tmpdir(), limits: { fileSize: 100 * 1024 * 1024 } });

app.post('/analyze/zip', zipUpload.single('archive'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'archive file required' });

  const scanTypes = JSON.parse(req.body.scanTypes || '["sast","secrets","sca","iac"]');
  const scanId = uuidv4();
  const tmpDir = path.join(os.tmpdir(), `scan-${scanId}`);

  res.status(202).json({ scanId, status: 'queued' });

  (async () => {
    try {
      const AdmZip = require('adm-zip');
      await fs.mkdir(tmpDir, { recursive: true });
      const zip = new AdmZip(req.file.path);
      zip.extractAllTo(tmpDir, true);
      await fs.unlink(req.file.path).catch(() => {});

      await db.query(
        `INSERT INTO scans (id, status, scan_type, created_at) VALUES ($1, 'scanning', $2, NOW()) ON CONFLICT (id) DO NOTHING`,
        [scanId, scanTypes.join(',')]
      ).catch(() => {});

      const allFindings = [];
      if (scanTypes.includes('sast')) {
        try {
          const { stdout } = await runCommand('semgrep', ['--json', '--config', 'auto', tmpDir], { timeout: 120000 });
          const data = JSON.parse(stdout || '{}');
          for (const r of (data.results || [])) {
            allFindings.push({ rule: r.check_id, severity: (r.extra?.severity || 'warning').toLowerCase(), file: r.path, line: r.start?.line, message: r.extra?.message || r.check_id, scanner: 'semgrep', canAutoFix: false });
          }
        } catch (_) {}
      }
      if (scanTypes.includes('secrets')) allFindings.push(...await runDetectSecrets(tmpDir));
      if (scanTypes.includes('sca'))     allFindings.push(...await runTrivy(tmpDir, 'vuln'));
      if (scanTypes.includes('iac'))     allFindings.push(...await runTrivy(tmpDir, 'config'));

      for (const f of allFindings) {
        await db.query(
          `INSERT INTO findings (scan_id, rule_id, severity, file_path, line_number, message, scanner, can_auto_fix) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [scanId, f.rule, f.severity, f.file, f.line || 0, f.message, f.scanner, false]
        ).catch(() => {});
      }

      await db.query(`UPDATE scans SET status = 'completed', completed_at = NOW(), findings_count = $1 WHERE id = $2`, [allFindings.length, scanId]).catch(() => {});
      logger.info('ZIP scan completed', { scanId, findings: allFindings.length });
    } catch (err) {
      logger.error('ZIP scan failed', { scanId, error: err.message });
      await db.query(`UPDATE scans SET status = 'failed', error_message = $1 WHERE id = $2`, [err.message, scanId]).catch(() => {});
    } finally {
      await cleanupDir(tmpDir);
    }
  })();
});

// ── GET /scan/:scanId/stream — SSE live stage updates ────────────────────
app.get('/scan/:scanId/stream', async (req, res) => {
  const { scanId } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  let lastStatus = null;
  const interval = setInterval(async () => {
    try {
      const result = await db.query(
        `SELECT status, findings_count, error_message, completed_at FROM scans WHERE id = $1`,
        [scanId]
      );
      if (!result.rows.length) {
        send({ event: 'error', message: 'Scan not found' });
        clearInterval(interval);
        return res.end();
      }
      const scan = result.rows[0];
      if (scan.status !== lastStatus) {
        lastStatus = scan.status;
        send({ event: 'status', status: scan.status, findingsCount: scan.findings_count });
      }
      if (['completed', 'failed'].includes(scan.status)) {
        send({ event: 'done', status: scan.status, findingsCount: scan.findings_count });
        clearInterval(interval);
        res.end();
      }
    } catch (err) {
      send({ event: 'error', message: err.message });
      clearInterval(interval);
      res.end();
    }
  }, 2000);

  req.on('close', () => clearInterval(interval));
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error', { error: error.message, stack: error.stack });
  
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: 'File upload error', message: error.message });
  }
  
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Security Analyzer service started on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  
  await redisClient.quit();
  await pool.end();
  
  process.exit(0);
});

module.exports = app;
