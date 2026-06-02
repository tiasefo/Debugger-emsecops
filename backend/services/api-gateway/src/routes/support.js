'use strict';
const express = require('express');
const router  = express.Router();

module.exports = function makeSupportRouter(db, glpi, email, logger) {

  // POST /api/v1/support/ticket
  router.post('/ticket', async (req, res) => {
    const { title, description, priority = 'medium', category } = req.body;
    if (!title) return res.status(400).json({ error: 'Bad Request', message: 'title required' });

    try {
      const userRes = await db.query(`SELECT name, email FROM users WHERE id = $1`, [req.user?.id]);
      const user = userRes.rows[0] || { name: 'Unknown', email: req.user?.email };

      let glpiId = null;
      try {
        const glpiRes = await glpi.createTicket({
          title,
          description,
          priority,
          category,
          requesterName: user.name,
          requesterEmail: user.email
        });
        glpiId = glpiRes.ticketId;
      } catch (glpiErr) {
        logger.warn('GLPI unavailable, storing locally', glpiErr.message);
      }

      // Store in local DB regardless
      const ticketRes = await db.query(
        `INSERT INTO support_tickets (tenant_id, user_id, glpi_ticket_id, title, description, priority, category)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [req.user?.tenantId, req.user?.id, glpiId, title, description, priority, category]
      );

      const ticketId = glpiId || ticketRes.rows[0].id;

      // Send confirmation email (non-blocking)
      email.sendTicketConfirmation({
        name: user.name,
        email: user.email,
        ticketId,
        title
      }).catch(() => {});

      logger.info('Support ticket created', { ticketId, glpiId, userId: req.user?.id });
      res.status(201).json({ success: true, ticketId, glpiId, title });

    } catch (err) {
      logger.error('Support ticket failed', err.message);
      res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
  });

  // GET /api/v1/support/tickets
  router.get('/tickets', async (req, res) => {
    try {
      const conditions = req.user?.isOperator ? [] : [`tenant_id = $1`];
      const params = req.user?.isOperator ? [] : [req.user?.tenantId];
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const result = await db.query(
        `SELECT * FROM support_tickets ${where} ORDER BY created_at DESC LIMIT 100`,
        params
      );

      // Also try to get from GLPI if available
      let glpiTickets = [];
      try {
        glpiTickets = await glpi.getTickets(req.user?.tenantId);
      } catch (_) {}

      res.json({ success: true, count: result.rows.length, tickets: result.rows, glpiTickets });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};
