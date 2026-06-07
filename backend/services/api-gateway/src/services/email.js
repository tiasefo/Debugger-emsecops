'use strict';
const nodemailer = require('nodemailer');

class EmailService {
  constructor(logger) {
    this.logger = logger;
    this.transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST   || 'smtppro.zoho.com',
      port:   parseInt(process.env.SMTP_PORT || '465'),
      secure: process.env.SMTP_SECURE !== 'false',
      auth: {
        user: process.env.SMTP_USER || 'sales@ssdc.cloud',
        pass: process.env.SMTP_PASS
      }
      // FIX M-11: Removed `tls: { rejectUnauthorized: false }`.
      // TLS certificate validation is now enforced (Node default).
      // If you use a self-signed cert in dev, set NODE_TLS_REJECT_UNAUTHORIZED=0
      // in your .env (never in production).
    });
    this.from = process.env.FROM_EMAIL || 'sales@ssdc.cloud';
  }

  async send({ to, subject, html, text }) {
    if (!process.env.SMTP_PASS) {
      this.logger.warn('SMTP_PASS not set — email skipped', { to, subject });
      return { skipped: true };
    }
    try {
      const info = await this.transporter.sendMail({
        from: `"Sentinel DevSecOps" <${this.from}>`,
        to, subject, html, text
      });
      this.logger.info('Email sent', { to, subject, messageId: info.messageId });
      return { success: true, messageId: info.messageId };
    } catch (err) {
      this.logger.error('Email send failed', { to, subject, error: err.message });
      throw err;
    }
  }

  async sendWelcome({ name, email, plan }) {
    return this.send({
      to: email,
      subject: 'Welcome to Sentinel DevSecOps',
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0d1b2e">Welcome to Sentinel, ${name}!</h2>
          <p>Your account has been created on the <strong>${plan}</strong> plan.</p>
          <p>Get started by connecting your first repository and running a security scan.</p>
          <a href="${process.env.APP_URL || 'http://localhost:5173'}/analysis"
             style="display:inline-block;background:#0d6efd;color:#fff;padding:10px 24px;border-radius:4px;text-decoration:none;margin-top:12px">
            Run Your First Scan
          </a>
          <hr style="margin:32px 0;border:none;border-top:1px solid #eee">
          <p style="color:#666;font-size:12px">Sentinel DevSecOps Platform — SSDC Cloud</p>
        </div>
      `,
      text: `Welcome to Sentinel, ${name}! Your account is ready on the ${plan} plan. Visit ${process.env.APP_URL || 'http://localhost:5173'} to get started.`
    });
  }

  async sendScanComplete({ name, email, scanId, findings, repo }) {
    const sev = (level) => findings.filter(f => f.severity === level).length;
    return this.send({
      to: email,
      subject: `Scan Complete: ${findings.length} findings in ${repo}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0d1b2e">Security Scan Complete</h2>
          <p>Scan <code>${scanId}</code> for <strong>${repo}</strong> has finished.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:8px;background:#dc3545;color:#fff;border-radius:4px 0 0 4px">Critical</td><td style="padding:8px;text-align:right"><strong>${sev('critical')}</strong></td></tr>
            <tr><td style="padding:8px;background:#fd7e14;color:#fff">High</td><td style="padding:8px;text-align:right"><strong>${sev('high')}</strong></td></tr>
            <tr><td style="padding:8px;background:#ffc107;color:#000">Medium</td><td style="padding:8px;text-align:right"><strong>${sev('medium')}</strong></td></tr>
            <tr><td style="padding:8px;background:#198754;color:#fff;border-radius:0 0 0 4px">Low</td><td style="padding:8px;text-align:right"><strong>${sev('low')}</strong></td></tr>
          </table>
          <a href="${process.env.APP_URL || 'http://localhost:5173'}/analysis?scanId=${scanId}"
             style="display:inline-block;background:#0d6efd;color:#fff;padding:10px 24px;border-radius:4px;text-decoration:none">
            View Full Report
          </a>
        </div>
      `
    });
  }

  async sendTicketConfirmation({ name, email, ticketId, title }) {
    return this.send({
      to: email,
      subject: `Support Ticket #${ticketId} Created: ${title}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#0d1b2e">Support Ticket Received</h2>
          <p>Hi ${name}, your support ticket has been created.</p>
          <p><strong>Ticket ID:</strong> #${ticketId}</p>
          <p><strong>Subject:</strong> ${title}</p>
          <p>Our team will respond within 24 hours (Business plan) or 4 hours (Enterprise plan).</p>
        </div>
      `
    });
  }
}

module.exports = EmailService;
