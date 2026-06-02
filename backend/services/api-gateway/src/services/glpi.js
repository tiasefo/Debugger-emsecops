'use strict';
const axios = require('axios');

class GLPIService {
  constructor(logger) {
    this.logger     = logger;
    this.baseUrl    = process.env.GLPI_API_URL    || 'http://10.0.0.175:8080/apirest.php';
    this.userToken  = process.env.GLPI_USER_TOKEN;
    this.appToken   = process.env.GLPI_APP_TOKEN;
  }

  async initSession() {
    const res = await axios.get(`${this.baseUrl}/initSession`, {
      headers: {
        'App-Token':     this.appToken,
        'Authorization': `user_token ${this.userToken}`
      }
    });
    return res.data.session_token;
  }

  async killSession(sessionToken) {
    try {
      await axios.get(`${this.baseUrl}/killSession`, {
        headers: { 'App-Token': this.appToken, 'Session-Token': sessionToken }
      });
    } catch (_) { /* best effort */ }
  }

  /**
   * Create a support ticket in GLPI
   * Priority: 1=Very Low, 2=Low, 3=Medium, 4=High, 5=Very High, 6=Major
   * Type: 1=Incident, 2=Request
   */
  async createTicket({ title, description, priority = 3, category, requesterName, requesterEmail }) {
    const priorityMap = { low: 2, medium: 3, high: 4, critical: 6 };
    const glpiPriority = priorityMap[priority] ?? 3;

    let sessionToken;
    try {
      sessionToken = await this.initSession();

      const body = {
        input: {
          name:     title,
          content:  description || title,
          priority: glpiPriority,
          type:     2,  // Request
          _users_id_requester: 0,
          requesttypes_id: 1  // Helpdesk
        }
      };

      const res = await axios.post(`${this.baseUrl}/Ticket`, body, {
        headers: {
          'App-Token':     this.appToken,
          'Session-Token': sessionToken,
          'Content-Type':  'application/json'
        }
      });

      const ticketId = res.data?.id || res.data?.[0]?.id;
      this.logger.info('GLPI ticket created', { ticketId, title });

      // Add a followup with requester info
      if (ticketId && requesterEmail) {
        await axios.post(`${this.baseUrl}/ITILFollowup`, {
          input: {
            items_id: ticketId,
            itemtype: 'Ticket',
            content:  `Submitted by: ${requesterName || 'N/A'} <${requesterEmail}>`,
            is_private: 0
          }
        }, {
          headers: {
            'App-Token':     this.appToken,
            'Session-Token': sessionToken,
            'Content-Type':  'application/json'
          }
        }).catch(() => {}); // non-fatal
      }

      return { success: true, ticketId };

    } catch (err) {
      this.logger.error('GLPI ticket creation failed', { error: err.response?.data || err.message });
      throw new Error(err.response?.data?.message || err.message);
    } finally {
      if (sessionToken) await this.killSession(sessionToken);
    }
  }

  async getTickets(tenantId) {
    let sessionToken;
    try {
      sessionToken = await this.initSession();
      const res = await axios.get(`${this.baseUrl}/Ticket`, {
        params: { range: '0-50', sort: 'date_mod', order: 'DESC' },
        headers: { 'App-Token': this.appToken, 'Session-Token': sessionToken }
      });
      return res.data || [];
    } catch (err) {
      this.logger.warn('GLPI getTickets failed', err.message);
      return [];
    } finally {
      if (sessionToken) await this.killSession(sessionToken);
    }
  }
}

module.exports = GLPIService;
