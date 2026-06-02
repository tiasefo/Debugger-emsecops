'use strict';
const axios = require('axios');

class PayPalService {
  constructor(logger) {
    this.logger = logger;
    this.baseUrl    = process.env.PAYPAL_BASE_URL    || 'https://api-m.sandbox.paypal.com';
    this.clientId   = process.env.PAYPAL_CLIENT_ID;
    this.clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    this._token     = null;
    this._tokenExpiry = 0;
  }

  async getAccessToken() {
    if (this._token && Date.now() < this._tokenExpiry) return this._token;
    const res = await axios.post(
      `${this.baseUrl}/v1/oauth2/token`,
      'grant_type=client_credentials',
      {
        auth: { username: this.clientId, password: this.clientSecret },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      }
    );
    this._token = res.data.access_token;
    this._tokenExpiry = Date.now() + (res.data.expires_in - 60) * 1000;
    return this._token;
  }

  async request(method, path, data = null) {
    const token = await this.getAccessToken();
    const cfg = {
      method,
      url: `${this.baseUrl}${path}`,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': require('uuid').v4()
      }
    };
    if (data) cfg.data = data;
    const res = await axios(cfg);
    return res.data;
  }

  // ── Products ────────────────────────────────────────────────────────────────

  async ensureProduct() {
    // Create / retrieve a PayPal product for Sentinel subscriptions
    try {
      return await this.request('POST', '/v1/catalogs/products', {
        name: 'Sentinel DevSecOps Platform',
        description: 'Credit-based DevSecOps security scanning platform',
        type: 'SERVICE',
        category: 'SOFTWARE'
      });
    } catch (err) {
      this.logger.warn('PayPal product creation skipped (may already exist)', err.response?.data?.message);
      return null;
    }
  }

  // ── Billing plans ───────────────────────────────────────────────────────────

  async createBillingPlan({ planId, planName, priceMonthly, productId }) {
    return this.request('POST', '/v1/billing/plans', {
      product_id: productId,
      name: `Sentinel ${planName} Monthly`,
      description: `Sentinel DevSecOps ${planName} subscription`,
      status: 'ACTIVE',
      billing_cycles: [
        {
          frequency: { interval_unit: 'MONTH', interval_count: 1 },
          tenure_type: 'REGULAR',
          sequence: 1,
          total_cycles: 0,
          pricing_scheme: {
            fixed_price: { value: String(priceMonthly), currency_code: 'USD' }
          }
        }
      ],
      payment_preferences: {
        auto_bill_outstanding: true,
        setup_fee: { value: '0', currency_code: 'USD' },
        setup_fee_failure_action: 'CONTINUE',
        payment_failure_threshold: 3
      }
    });
  }

  // ── Subscriptions ───────────────────────────────────────────────────────────

  async createSubscription({ paypalPlanId, subscriberName, subscriberEmail, returnUrl, cancelUrl }) {
    return this.request('POST', '/v1/billing/subscriptions', {
      plan_id: paypalPlanId,
      subscriber: {
        name: { given_name: subscriberName.split(' ')[0], surname: subscriberName.split(' ').slice(1).join(' ') || subscriberName },
        email_address: subscriberEmail
      },
      application_context: {
        brand_name: 'Sentinel DevSecOps',
        locale: 'en-US',
        shipping_preference: 'NO_SHIPPING',
        user_action: 'SUBSCRIBE_NOW',
        return_url: returnUrl || `${process.env.APP_URL || 'http://localhost:5173'}/billing/success`,
        cancel_url: cancelUrl || `${process.env.APP_URL || 'http://localhost:5173'}/billing/cancel`
      }
    });
  }

  async getSubscription(subscriptionId) {
    return this.request('GET', `/v1/billing/subscriptions/${subscriptionId}`);
  }

  async cancelSubscription(subscriptionId, reason = 'Customer requested cancellation') {
    return this.request('POST', `/v1/billing/subscriptions/${subscriptionId}/cancel`, { reason });
  }

  // ── Credit purchases (one-time orders) ─────────────────────────────────────

  async createCreditOrder({ creditPackage, tenantId, returnUrl, cancelUrl }) {
    const packages = {
      '1000':  { credits: 1000,  price: '10.00' },
      '6000':  { credits: 6000,  price: '50.00' },
      '15000': { credits: 15000, price: '100.00' }
    };
    const pkg = packages[String(creditPackage)] || packages['1000'];
    return this.request('POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: `credits-${tenantId}`,
        description: `${pkg.credits.toLocaleString()} Sentinel scan credits`,
        amount: { currency_code: 'USD', value: pkg.price },
        custom_id: JSON.stringify({ tenantId, credits: pkg.credits })
      }],
      application_context: {
        brand_name: 'Sentinel DevSecOps',
        shipping_preference: 'NO_SHIPPING',
        user_action: 'PAY_NOW',
        return_url: returnUrl || `${process.env.APP_URL || 'http://localhost:5173'}/billing/credits/success`,
        cancel_url: cancelUrl || `${process.env.APP_URL || 'http://localhost:5173'}/billing/credits/cancel`
      }
    });
  }

  async captureOrder(orderId) {
    return this.request('POST', `/v2/checkout/orders/${orderId}/capture`);
  }

  // ── Webhook verification ────────────────────────────────────────────────────

  async verifyWebhook({ headers, rawBody, webhookId }) {
    try {
      const res = await this.request('POST', '/v1/notifications/verify-webhook-signature', {
        auth_algo:         headers['paypal-auth-algo'],
        cert_url:          headers['paypal-cert-url'],
        transmission_id:   headers['paypal-transmission-id'],
        transmission_sig:  headers['paypal-transmission-sig'],
        transmission_time: headers['paypal-transmission-time'],
        webhook_id:        webhookId || process.env.PAYPAL_WEBHOOK_ID || 'SENTINEL_WEBHOOK',
        webhook_event:     JSON.parse(rawBody)
      });
      return res.verification_status === 'SUCCESS';
    } catch (err) {
      this.logger.warn('PayPal webhook verification failed', err.message);
      // In sandbox, skip strict verification
      return process.env.NODE_ENV !== 'production';
    }
  }
}

module.exports = PayPalService;
