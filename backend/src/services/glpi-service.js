// GLPI Ticketing System Integration
const axios = require('axios');
const crypto = require('crypto');

class GLPIService {
  constructor(config = {}) {
    this.baseUrl = config.baseUrl || process.env.GLPI_BASE_URL || 'https://glpi.company.com/api/';
    this.apiToken = config.apiToken || process.env.GLPI_API_TOKEN;
    this.username = config.username || process.env.GLPI_USERNAME;
    this.password = config.password || process.env.GLPI_PASSWORD;
    this.timeout = config.timeout || 30000;
    this.retryAttempts = config.retryAttempts || 3;
    
    // Initialize axios instance with default configuration
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiToken}`
      }
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (request) => {
        console.log(`GLPI API Request: ${request.method?.toUpperCase()} ${request.url}`);
        return request;
      },
      (error) => {
        console.error('GLPI API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        console.error('GLPI API Response Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Initialize GLPI session
   */
  async initSession() {
    try {
      const response = await this.client.post('initSession', {
        auth: this.apiToken
      });
      
      if (response.data && response.data.session_token) {
        this.sessionToken = response.data.session_token;
        this.client.defaults.headers['Session-Token'] = this.sessionToken;
        return this.sessionToken;
      }
      
      throw new Error('Failed to initialize GLPI session');
    } catch (error) {
      console.error('GLPI Session Initialization Error:', error);
      throw error;
    }
  }

  /**
   * Kill GLPI session
   */
  async killSession() {
    try {
      if (this.sessionToken) {
        await this.client.post('killSession');
        delete this.sessionToken;
        delete this.client.defaults.headers['Session-Token'];
      }
    } catch (error) {
      console.error('GLPI Session Kill Error:', error);
      // Don't throw error for cleanup operations
    }
  }

  /**
   * Create a new ticket
   */
  async createTicket(ticketData) {
    try {
      const payload = {
        input: {
          name: ticketData.title || 'Security Incident',
          content: ticketData.description || '',
          type: ticketData.type || 2, // 2 = Incident, 1 = Request
          urgency: ticketData.urgency || 3, // 1=Low, 2=Medium, 3=High, 4=Very High, 5=Critical
          impact: ticketData.impact || 2, // 1=Low, 2=Medium, 3=High
          priority: ticketData.priority || 3, // 1=Low, 2=Medium, 3=High, 4=Very High, 5=Critical
          status: ticketData.status || 2, // 2=New, 1=Assigned, 3=Planning, 4=Waiting, 5=Solved, 6=Closed
          itilcategories_id: ticketData.categoryId || 0,
          requesttypes_id: ticketData.requestTypeId || 1, // 1=Web, 2=Email, 3=API, etc.
          users_id_recipient: ticketData.recipientId || 0,
          users_id_requester: ticketData.requesterId || 0,
          _users_id_assignee: ticketData.assigneeId || 0,
          _suppliers_id_assignee: ticketData.supplierId || 0,
          entities_id: ticketData.entityId || 0,
          locations_id: ticketData.locationId || 0,
          date: ticketData.date || new Date().toISOString(),
          _auto_update_timestamp: true,
          ...ticketData.additionalFields
        }
      };

      const response = await this.client.post('Ticket', payload);
      
      if (response.data && response.data.id) {
        return {
          success: true,
          ticketId: response.data.id,
          message: 'Ticket created successfully',
          data: response.data
        };
      }
      
      throw new Error('Failed to create ticket - no ID returned');
    } catch (error) {
      console.error('GLPI Create Ticket Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Get ticket details
   */
  async getTicket(ticketId) {
    try {
      const response = await this.client.get(`Ticket/${ticketId}`);
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Get Ticket Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Update ticket
   */
  async updateTicket(ticketId, updateData) {
    try {
      const payload = {
        input: {
          id: ticketId,
          ...updateData
        }
      };

      const response = await this.client.put(`Ticket/${ticketId}`, payload);
      
      return {
        success: true,
        message: 'Ticket updated successfully',
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Update Ticket Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Add ticket follow-up
   */
  async addTicketFollowUp(ticketId, followUpData) {
    try {
      const payload = {
        input: {
          tickets_id: ticketId,
          content: followUpData.content || '',
          is_private: followUpData.isPrivate || 0,
          users_id: followUpData.userId || 0,
          date: followUpData.date || new Date().toISOString(),
          _auto_update_timestamp: true,
          ...followUpData.additionalFields
        }
      };

      const response = await this.client.post('TicketFollowup', payload);
      
      return {
        success: true,
        message: 'Follow-up added successfully',
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Add Follow-up Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Add ticket task
   */
  async addTicketTask(ticketId, taskData) {
    try {
      const payload = {
        input: {
          tickets_id: ticketId,
          content: taskData.content || '',
          state: taskData.state || 1, // 1=Todo, 2=In Progress, 3=Done
          users_id: taskData.userId || 0,
          users_id_tech: taskData.technicianId || 0,
          time: taskData.time || 0,
          date: taskData.date || new Date().toISOString(),
          _auto_update_timestamp: true,
          ...taskData.additionalFields
        }
      };

      const response = await this.client.post('TicketTask', payload);
      
      return {
        success: true,
        message: 'Task added successfully',
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Add Task Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Search tickets
   */
  async searchTickets(searchCriteria) {
    try {
      const criteria = {
        criteria: [
          {
            field: '1', // Name field
            searchtype: 'contains',
            value: searchCriteria.search || ''
          },
          {
            field: '12', // Status field
            searchtype: 'equals',
            value: searchCriteria.status || ''
          },
          {
            field: '15', // Type field
            searchtype: 'equals',
            value: searchCriteria.type || ''
          }
        ],
        sort: searchCriteria.sort || '15',
        order: searchCriteria.order || 'DESC',
        range: searchCriteria.range || '0-50',
        forcedisplay: searchCriteria.displayFields || '1,2,3,4,5,6,7,8,12,15,16,17,18,19,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90'
      };

      const response = await this.client.post('search/Ticket', criteria);
      
      return {
        success: true,
        data: response.data,
        total: response.data.totalcount || 0
      };
    } catch (error) {
      console.error('GLPI Search Tickets Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Get users
   */
  async getUsers(searchCriteria = {}) {
    try {
      const criteria = {
        criteria: searchCriteria.criteria || [],
        sort: searchCriteria.sort || '2',
        order: searchCriteria.order || 'ASC',
        range: searchCriteria.range || '0-100',
        forcedisplay: searchCriteria.displayFields || '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16'
      };

      const response = await this.client.post('search/User', criteria);
      
      return {
        success: true,
        data: response.data,
        total: response.data.totalcount || 0
      };
    } catch (error) {
      console.error('GLPI Get Users Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Get ITIL categories
   */
  async getITILCategories() {
    try {
      const response = await this.client.get('ITILCategory');
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Get ITIL Categories Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Get entities
   */
  async getEntities() {
    try {
      const response = await this.client.get('Entity');
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Get Entities Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Upload file attachment
   */
  async uploadFile(fileData) {
    try {
      const formData = new FormData();
      formData.append('filename', fileData.filename);
      formData.append('file', fileData.buffer);
      formData.append('manifest', JSON.stringify({
        name: fileData.filename,
        size: fileData.buffer.length,
        mimetype: fileData.mimetype
      }));

      const response = await this.client.post('Document', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      return {
        success: true,
        documentId: response.data.id,
        message: 'File uploaded successfully',
        data: response.data
      };
    } catch (error) {
      console.error('GLPI Upload File Error:', error);
      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Create security incident ticket
   */
  async createSecurityIncident(incidentData) {
    const ticketData = {
      title: `Security Incident: ${incidentData.type || 'Unknown'}`,
      description: this.formatSecurityIncidentDescription(incidentData),
      type: 2, // Incident
      urgency: this.mapSeverityToUrgency(incidentData.severity),
      impact: this.mapImpactToImpact(incidentData.impact),
      priority: this.calculatePriority(incidentData.severity, incidentData.impact),
      categoryId: this.getSecurityCategoryId(),
      requestTypeId: 3, // API
      additionalFields: {
        _tickettemplate_name: 'Security Incident',
        _security_incident_type: incidentData.type,
        _security_incident_source: incidentData.source,
        _security_incident_severity: incidentData.severity,
        _security_incident_assets: incidentData.affectedAssets,
        _security_incident_timeline: incidentData.timeline
      }
    };

    return await this.createTicket(ticketData);
  }

  /**
   * Format security incident description
   */
  formatSecurityIncidentDescription(incidentData) {
    const sections = [];
    
    sections.push('## Security Incident Details');
    sections.push(`**Type:** ${incidentData.type || 'Unknown'}`);
    sections.push(`**Severity:** ${incidentData.severity || 'Unknown'}`);
    sections.push(`**Impact:** ${incidentData.impact || 'Unknown'}`);
    sections.push(`**Source:** ${incidentData.source || 'Unknown'}`);
    sections.push(`**Detected:** ${incidentData.detectedAt || new Date().toISOString()}`);
    
    if (incidentData.description) {
      sections.push('\n## Description');
      sections.push(incidentData.description);
    }
    
    if (incidentData.affectedAssets && incidentData.affectedAssets.length > 0) {
      sections.push('\n## Affected Assets');
      incidentData.affectedAssets.forEach(asset => {
        sections.push(`- ${asset.type}: ${asset.name} (${asset.id})`);
      });
    }
    
    if (incidentData.timeline && incidentData.timeline.length > 0) {
      sections.push('\n## Timeline');
      incidentData.timeline.forEach(event => {
        sections.push(`- ${event.timestamp}: ${event.description}`);
      });
    }
    
    if (incidentData.recommendations) {
      sections.push('\n## Recommendations');
      sections.push(incidentData.recommendations);
    }
    
    return sections.join('\n\n');
  }

  /**
   * Map severity to GLPI urgency
   */
  mapSeverityToUrgency(severity) {
    const mapping = {
      'low': 1,
      'medium': 2,
      'high': 3,
      'critical': 4,
      'severe': 5
    };
    
    return mapping[severity?.toLowerCase()] || 3;
  }

  /**
   * Map impact to GLPI impact
   */
  mapImpactToImpact(impact) {
    const mapping = {
      'low': 1,
      'medium': 2,
      'high': 3
    };
    
    return mapping[impact?.toLowerCase()] || 2;
  }

  /**
   * Calculate priority based on severity and impact
   */
  calculatePriority(severity, impact) {
    const urgency = this.mapSeverityToUrgency(severity);
    const impactValue = this.mapImpactToImpact(impact);
    
    // Simple priority calculation: (urgency + impact) / 2, rounded
    const priority = Math.round((urgency + impactValue) / 2);
    
    return Math.min(5, Math.max(1, priority));
  }

  /**
   * Get security category ID (should be configured based on GLPI setup)
   */
  getSecurityCategoryId() {
    // This should be configured based on your GLPI setup
    // For now, return a default value
    return process.env.GLPI_SECURITY_CATEGORY_ID || 1;
  }

  /**
   * Sync security incident with ticket
   */
  async syncSecurityIncident(incidentId, ticketData) {
    try {
      // First, try to find existing ticket
      const searchResult = await this.searchTickets({
        search: incidentId,
        range: '0-1'
      });

      if (searchResult.success && searchResult.data.length > 0) {
        // Update existing ticket
        const ticket = searchResult.data[0];
        return await this.updateTicket(ticket.id, ticketData);
      } else {
        // Create new ticket
        return await this.createSecurityIncident({
          id: incidentId,
          ...ticketData
        });
      }
    } catch (error) {
      console.error('GLPI Sync Security Incident Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get ticket statistics
   */
  async getTicketStatistics(dateRange = '30') {
    try {
      const criteria = {
        criteria: [
          {
            field: '15', // Date field
            searchtype: 'more_than',
            value: `-${dateRange}`
          }
        ],
        sort: '15',
        order: 'DESC',
        range: '0-1000',
        forcedisplay: '12,15,16,17,18,19,21,22,23,24,25,26,27,28,29,30'
      };

      const response = await this.client.post('search/Ticket', criteria);
      
      if (response.success && response.data.length > 0) {
        const stats = {
          total: response.data.length,
          byStatus: {},
          byType: {},
          byUrgency: {},
          byPriority: {}
        };

        response.data.forEach(ticket => {
          // Count by status
          const status = ticket['12'] || 'unknown';
          stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;

          // Count by type
          const type = ticket['15'] || 'unknown';
          stats.byType[type] = (stats.byType[type] || 0) + 1;

          // Count by urgency
          const urgency = ticket['16'] || 'unknown';
          stats.byUrgency[urgency] = (stats.byUrgency[urgency] || 0) + 1;

          // Count by priority
          const priority = ticket['17'] || 'unknown';
          stats.byPriority[priority] = (stats.byPriority[priority] || 0) + 1;
        });

        return {
          success: true,
          data: stats
        };
      }

      return {
        success: true,
        data: {
          total: 0,
          byStatus: {},
          byType: {},
          byUrgency: {},
          byPriority: {}
        }
      };
    } catch (error) {
      console.error('GLPI Get Statistics Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = GLPIService;
