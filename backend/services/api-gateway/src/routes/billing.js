'use strict';
const express = require('express');
const router  = express.Router();

module.exports = function makeBillingRouter(db, paypal, logger) {

  // ── GET /api/v1/billing/plans ──────────────────────────────────────────────
  router.get('/plans', async (_req, res) => {
    try {
      const result = await db.query(`SELECT * FROM billing_plans WHERE is_active = true ORDER BY price_monthly`);
      res.json({ success: true, plans: result.rows });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // ── GET /api/v1/billing/subscription ──────────────────────────────────────
  router.get('/subscription', async (req, res) => {
    try {
      const result = await db.query(
        `SELECT s.*, p.name AS plan_name, p.price_monthly, p.features, p.max_projects
         FROM subscriptions s
         JOIN billing_plans p ON p.id = s.plan_id
         WHERE s.tenant_id = $1 AND s.status = 'active'
         LIMIT 1`,
        [req.user.tenantId]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'No active subscription' });
      res.json({ success: true, subscription: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // ── GET /api/v1/billing/credits ────────────────────────────────────────────
  router.get('/credits', async (req, res) => {
    try {
      const subResult = await db.query(
        `SELECT credits_remaining, credits_total, plan_id FROM subscriptions WHERE tenant_id = $1 AND status = 'active' LIMIT 1`,
        [req.user.tenantId]
      );
      const txResult = await db.query(
        `SELECT ct.*, TO_CHAR(ct.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
         FROM credit_transactions ct
         WHERE ct.tenant_id = $1 ORDER BY ct.created_at DESC LIMIT 50`,
        [req.user.tenantId]
      );
      const sub = subResult.rows[0] || { credits_remaining: 0, credits_total: 0, plan_id: 'free' };
      res.json({
        success: true,
        creditsRemaining: sub.credits_remaining,
        creditsTotal: sub.credits_total,
        plan: sub.plan_id,
        transactions: txResult.rows
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // ── POST /api/v1/billing/subscribe (PayPal) ────────────────────────────────
  router.post('/subscribe', async (req, res) => {
    const { planId } = req.body;
    if (!planId) return res.status(400).json({ error: 'planId required' });

    try {
      const planRes = await db.query(`SELECT * FROM billing_plans WHERE id = $1`, [planId]);
      if (!planRes.rows.length) return res.status(404).json({ error: 'Plan not found' });
      const plan = planRes.rows[0];

      if (plan.price_monthly === 0) {
        // Free plan — activate directly
        await db.query(
          `INSERT INTO subscriptions (tenant_id, plan_id, status, credits_remaining, credits_total, current_period_end)
           VALUES ($1, $2, 'active', $3, $3, NOW() + INTERVAL '1 month')
           ON CONFLICT DO NOTHING`,
          [req.user.tenantId, planId, plan.monthly_credits]
        );
        return res.json({ success: true, activated: true, plan: planId });
      }

      // Create PayPal subscription
      const userRes = await db.query(`SELECT name, email FROM users WHERE id = $1`, [req.user.id]);
      const user = userRes.rows[0];

      // We need a PayPal plan ID — in production you'd store these after creation
      // For sandbox: create an ad-hoc PayPal plan
      let paypalPlanId = process.env[`PAYPAL_PLAN_${planId.toUpperCase()}`];

      if (!paypalPlanId) {
        // Create product + plan on the fly (sandbox)
        const product = await paypal.ensureProduct();
        const ppPlan = await paypal.createBillingPlan({
          planId,
          planName: plan.name,
          priceMonthly: plan.price_monthly,
          productId: product?.id || 'SENTINEL-PROD'
        });
        paypalPlanId = ppPlan?.id;
      }

      if (!paypalPlanId) {
        return res.status(502).json({ error: 'PayPal plan creation failed' });
      }

      const subscription = await paypal.createSubscription({
        paypalPlanId,
        subscriberName:  user.name,
        subscriberEmail: user.email
      });

      // Store pending subscription
      await db.query(
        `INSERT INTO subscriptions (tenant_id, plan_id, status, credits_remaining, credits_total, paypal_subscription_id, current_period_end)
         VALUES ($1, $2, 'pending', 0, 0, $3, NOW() + INTERVAL '1 month')
         ON CONFLICT DO NOTHING`,
        [req.user.tenantId, planId, subscription.id]
      ).catch(() => {
        db.query(`UPDATE subscriptions SET paypal_subscription_id = $1, status = 'pending' WHERE tenant_id = $2`,
          [subscription.id, req.user.tenantId]);
      });

      // Find approval URL
      const approvalUrl = subscription.links?.find(l => l.rel === 'approve')?.href;
      res.json({ success: true, subscriptionId: subscription.id, approvalUrl, plan: planId });

    } catch (err) {
      logger.error('Subscribe failed', err.message);
      res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
  });

  // ── POST /api/v1/billing/credits/purchase ─────────────────────────────────
  router.post('/credits/purchase', async (req, res) => {
    const { credits = 1000 } = req.body;
    try {
      const order = await paypal.createCreditOrder({
        creditPackage: credits,
        tenantId: req.user.tenantId
      });
      const approvalUrl = order.links?.find(l => l.rel === 'approve')?.href;
      res.json({ success: true, orderId: order.id, approvalUrl, credits: parseInt(credits) });
    } catch (err) {
      logger.error('Credit purchase failed', err.message);
      res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
  });

  // ── POST /api/v1/billing/credits/capture ──────────────────────────────────
  router.post('/credits/capture', async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ error: 'orderId required' });
    try {
      const capture = await paypal.captureOrder(orderId);
      if (capture.status !== 'COMPLETED') {
        return res.status(400).json({ error: 'Payment not completed', status: capture.status });
      }
      // Extract credits from custom_id
      const customId = capture.purchase_units?.[0]?.payments?.captures?.[0]?.custom_id;
      let credits = 1000;
      if (customId) {
        try { credits = JSON.parse(customId).credits || 1000; } catch (_) {}
      }
      // Add credits
      await db.query(
        `UPDATE subscriptions SET credits_remaining = credits_remaining + $1 WHERE tenant_id = $2`,
        [credits, req.user.tenantId]
      );
      await db.query(
        `INSERT INTO credit_transactions (tenant_id, amount, type, description)
         VALUES ($1, $2, 'purchase', $3)`,
        [req.user.tenantId, credits, `PayPal order ${orderId}`]
      );
      res.json({ success: true, creditsAdded: credits });
    } catch (err) {
      logger.error('Credit capture failed', err.message);
      res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
  });

  // ── POST /webhooks/paypal ─────────────────────────────────────────────────
  router.post('/webhooks/paypal', express.raw({ type: 'application/json' }), async (req, res) => {
    try {
      const rawBody = req.body.toString();
      const verified = await paypal.verifyWebhook({ headers: req.headers, rawBody });
      if (!verified) {
        return res.status(400).json({ error: 'Webhook verification failed' });
      }

      const event = JSON.parse(rawBody);
      const eventType = event.event_type;
      logger.info('PayPal webhook received', { eventType });

      if (eventType === 'BILLING.SUBSCRIPTION.ACTIVATED') {
        const subId = event.resource?.id;
        const tenantResult = await db.query(
          `SELECT tenant_id, plan_id FROM subscriptions WHERE paypal_subscription_id = $1`, [subId]
        );
        if (tenantResult.rows.length) {
          const { tenant_id, plan_id } = tenantResult.rows[0];
          const planRes = await db.query(`SELECT monthly_credits FROM billing_plans WHERE id = $1`, [plan_id]);
          const credits = planRes.rows[0]?.monthly_credits || 300;
          await db.query(
            `UPDATE subscriptions SET status = 'active', credits_remaining = $1, credits_total = $1, updated_at = NOW()
             WHERE paypal_subscription_id = $2`,
            [credits, subId]
          );
          await db.query(
            `INSERT INTO credit_transactions (tenant_id, amount, type, description)
             VALUES ($1, $2, 'monthly_reset', 'Subscription activated — credits added')`,
            [tenant_id, credits]
          );
          logger.info('Subscription activated', { tenantId: tenant_id, credits });
        }
      }

      if (eventType === 'BILLING.SUBSCRIPTION.CANCELLED' || eventType === 'BILLING.SUBSCRIPTION.EXPIRED') {
        const subId = event.resource?.id;
        await db.query(
          `UPDATE subscriptions SET status = 'cancelled', cancel_at_period_end = true, updated_at = NOW()
           WHERE paypal_subscription_id = $1`, [subId]
        );
      }

      if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
        const customId = event.resource?.custom_id;
        if (customId) {
          try {
            const { tenantId, credits } = JSON.parse(customId);
            await db.query(
              `UPDATE subscriptions SET credits_remaining = credits_remaining + $1 WHERE tenant_id = $2`,
              [credits, tenantId]
            );
            await db.query(
              `INSERT INTO credit_transactions (tenant_id, amount, type, description)
               VALUES ($1, $2, 'purchase', 'Additional credits via PayPal')`,
              [tenantId, credits]
            );
          } catch (_) {}
        }
      }

      res.json({ received: true });
    } catch (err) {
      logger.error('PayPal webhook error', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};
