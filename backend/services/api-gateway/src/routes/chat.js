'use strict';
const express = require('express');
const axios   = require('axios');

const SYSTEM_PROMPT = `You are the Sentinel AI assistant — a helpful security expert embedded in the Sentinel DevSecOps platform.

Platform capabilities:
- SAST (Static Application Security Testing) using Semgrep, Bandit, ESLint
- Secrets scanning using detect-secrets
- SCA (Software Composition Analysis) using Trivy to find vulnerable dependencies  
- IaC scanning (Terraform, Kubernetes, Helm, Dockerfile) using Trivy
- Git repo scanning, ZIP archive scanning, or direct file upload
- CI/CD pipeline integration via webhook
- RBAC access review (Azure AD PIM-style)

Subscription tiers:
- Free ($0): 300 credits/month, SAST + Secrets, file upload only
- Developer ($29/mo): 2,500 credits/month, adds SCA + Git URL + ZIP upload
- Business ($149/mo): 15,000 credits/month, adds IaC + K8s RBAC + CI/CD webhooks
- Enterprise ($599/mo): 100,000 credits/month, full access including container scanning, SSO, API security

Credits: Each scan consumes 100 credits regardless of how many scan types are selected.

Be concise, helpful, and security-focused. Answer questions about the platform, explain vulnerability findings, suggest remediation steps, or help users understand DevSecOps concepts.`;

module.exports = function makeChatRouter(logger) {
  const router = express.Router();
  const OLLAMA_URL = process.env.OLLAMA_SERVICE_URL || 'http://ollama-service:11434';

  // POST /api/v1/chat
  router.post('/', async (req, res) => {
    const { message, messages = [], model } = req.body;
    if (!message && messages.length === 0) {
      return res.status(400).json({ error: 'Bad Request', message: 'message or messages required' });
    }

    const chatMessages = messages.length > 0 ? messages : [{ role: 'user', content: message }];

    // Inject system prompt at the start if not already there
    const payload = {
      model: model || process.env.OLLAMA_MODEL || 'llama3.2',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...chatMessages
      ],
      stream: false
    };

    try {
      const response = await axios.post(`${OLLAMA_URL}/api/chat`, payload, { timeout: 60000 });
      const content = response.data?.message?.content || response.data?.response || '';
      res.json({ success: true, content, model: response.data?.model, done: response.data?.done });
    } catch (err) {
      logger.warn('Ollama request failed', err.message);

      // Try fallback model if original model not found
      if (err.response?.status === 404 && payload.model !== 'llama2') {
        try {
          payload.model = 'llama2';
          const resp2 = await axios.post(`${OLLAMA_URL}/api/chat`, payload, { timeout: 60000 });
          const content2 = resp2.data?.message?.content || '';
          return res.json({ success: true, content: content2, model: 'llama2' });
        } catch (_) {}
      }

      res.status(503).json({
        error: 'AI Assistant Unavailable',
        message: 'The AI assistant is temporarily unavailable. Please try again shortly.',
        fallback: true
      });
    }
  });

  // GET /api/v1/chat/models — list available Ollama models
  router.get('/models', async (_req, res) => {
    try {
      const response = await axios.get(`${OLLAMA_URL}/api/tags`, { timeout: 10000 });
      const models = (response.data?.models || []).map(m => ({ name: m.name, size: m.size }));
      res.json({ success: true, models });
    } catch (err) {
      res.status(503).json({ error: 'Unavailable', models: [] });
    }
  });

  return router;
};
