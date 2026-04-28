const express = require('express');
const router = express.Router();
const { getDb } = require('../database/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/dashboard', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const firstDayMonth = today.substring(0, 7) + '-01';

  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) as value FROM orders WHERE status != 'cancelled'").get().value;
  const todayRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) as value FROM orders WHERE DATE(created_at) = ? AND status != 'cancelled'").get(today).value;
  const monthRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) as value FROM orders WHERE created_at >= ? AND status != 'cancelled'").get(firstDayMonth).value;
  const totalOrders = db.prepare("SELECT COUNT(*) as value FROM orders").get().value;
  const todayOrders = db.prepare("SELECT COUNT(*) as value FROM orders WHERE DATE(created_at) = ?").get(today).value;
  const pendingOrders = db.prepare("SELECT COUNT(*) as value FROM orders WHERE status = 'pending'").get().value;
  const totalProducts = db.prepare("SELECT COUNT(*) as value FROM products WHERE active = 1").get().value;
  const lowStockCount = db.prepare("SELECT COUNT(*) as value FROM products WHERE stock <= min_stock AND active = 1").get().value;
  const totalCustomers = db.prepare("SELECT COUNT(*) as value FROM users WHERE role = 'customer'").get().value;

  res.json({
    revenue: { total: totalRevenue, today: todayRevenue, month: monthRevenue },
    orders: { total: totalOrders, today: todayOrders, pending: pendingOrders },
    products: { total: totalProducts, lowStock: lowStockCount },
    customers: { total: totalCustomers },
  });
});

router.get('/sales-chart', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const { period = '7d' } = req.query;
  let days = 7;
  if (period === '30d') days = 30;
  if (period === '90d') days = 90;
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceDate = since.toISOString().split('T')[0];

  const data = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue
    FROM orders WHERE status != 'cancelled' AND created_at >= ?
    GROUP BY DATE(created_at) ORDER BY date ASC
  `).all(sinceDate);
  res.json(data);
});

router.get('/top-products', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const { limit = 10 } = req.query;
  const data = db.prepare(`
    SELECT p.id, p.name, SUM(oi.quantity) as units_sold, SUM(oi.subtotal) as revenue
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    JOIN orders o ON oi.order_id = o.id
    WHERE o.status != 'cancelled'
    GROUP BY p.id ORDER BY units_sold DESC LIMIT ?
  `).all(Number(limit));
  res.json(data);
});

router.get('/orders-by-status', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const data = db.prepare("SELECT status, COUNT(*) as count FROM orders GROUP BY status").all();
  res.json(data);
});

router.get('/category-sales', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const data = db.prepare(`
    SELECT c.name as category, SUM(oi.subtotal) as revenue, SUM(oi.quantity) as units
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    JOIN categories c ON p.category_id = c.id
    JOIN orders o ON oi.order_id = o.id
    WHERE o.status != 'cancelled'
    GROUP BY c.id ORDER BY revenue DESC
  `).all();
  res.json(data);
});

module.exports = router;
