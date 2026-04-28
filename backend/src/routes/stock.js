const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const logger = require('../logger');

router.post('/adjust', authenticate, requireAdmin, (req, res) => {
  const { product_id, quantity, type, reason } = req.body;
  if (!product_id || quantity === undefined || !type) return res.status(400).json({ error: 'Datos incompletos' });
  if (!['in', 'out', 'adjustment'].includes(type)) return res.status(400).json({ error: 'Tipo inválido: use in, out o adjustment' });

  const db = getDb();
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(product_id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado' });

  let newStock = product.stock;
  if (type === 'in') newStock += quantity;
  else if (type === 'out') newStock -= quantity;
  else newStock = quantity;

  if (newStock < 0) return res.status(400).json({ error: 'Stock no puede ser negativo' });

  db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?").run(newStock, product_id);
  db.prepare("INSERT INTO stock_movements (id, product_id, type, quantity, reason, user_id) VALUES (?, ?, ?, ?, ?, ?)")
    .run(uuidv4(), product_id, type, quantity, reason || null, req.user.id);
  logger.info('Movimiento de stock aplicado', { productId: product_id, type, quantity, userId: req.user.id });

  const updated = db.prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?").get(product_id);
  res.json(updated);
});

router.get('/movements', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const { product_id, from, to, type, search, page = 1, limit = 50 } = req.query;
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const safePage = Math.max(Number(page) || 1, 1);
  let query = `SELECT sm.*, p.name as product_name, u.name as user_name FROM stock_movements sm JOIN products p ON sm.product_id = p.id LEFT JOIN users u ON sm.user_id = u.id WHERE 1=1`;
  let countQuery = `SELECT COUNT(*) as count FROM stock_movements sm JOIN products p ON sm.product_id = p.id LEFT JOIN users u ON sm.user_id = u.id WHERE 1=1`;
  const params = [];
  const add = (clause, value) => {
    query += clause;
    countQuery += clause;
    params.push(value);
  };
  if (product_id) add(' AND sm.product_id = ?', product_id);
  if (type && type !== 'all') add(' AND sm.type = ?', type);
  if (from) add(' AND sm.created_at >= ?', from);
  if (to) add(' AND sm.created_at <= ?', to + ' 23:59:59');
  if (search) {
    query += ' AND (p.name LIKE ? OR sm.reason LIKE ? OR u.name LIKE ?)';
    countQuery += ' AND (p.name LIKE ? OR sm.reason LIKE ? OR u.name LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY sm.created_at DESC LIMIT ? OFFSET ?';
  const movements = db.prepare(query).all(...params, safeLimit, (safePage - 1) * safeLimit);
  const total = db.prepare(countQuery).get(...params).count;
  res.json({ movements, total, page: safePage, pages: Math.ceil(total / safeLimit) || 1 });
});

module.exports = router;
