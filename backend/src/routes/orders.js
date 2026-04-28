const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { getBusinessConfig } = require('../config');
const { sendOrderConfirmation } = require('../mailer');
const logger = require('../logger');

const router = express.Router();

const VALID_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

function pagination(req, fallback = 20) {
  const limit = Math.min(Math.max(Number(req.query.limit) || fallback, 1), 500);
  const page = Math.max(Number(req.query.page) || 1, 1);
  return { limit, page, offset: (page - 1) * limit };
}

function calcAmounts(subtotal, discount = 0) {
  const ivaRate = getBusinessConfig().ivaRate;
  const discountAmount = Math.max(0, Math.min(Number(discount) || 0, Math.max(subtotal - 1, 0)));
  const taxable = Math.max(subtotal - discountAmount, 0);
  const taxAmount = Math.round(taxable * ivaRate);
  return { subtotal, discountAmount, taxAmount, total: taxable + taxAmount };
}

function orderWhere(req) {
  const { status, from, to, payment_method, search } = req.query;
  let where = 'WHERE 1=1';
  const params = [];
  if (status) { where += ' AND status = ?'; params.push(status); }
  if (payment_method) { where += ' AND payment_method = ?'; params.push(payment_method); }
  if (from) { where += ' AND created_at >= ?'; params.push(from); }
  if (to) { where += ' AND created_at <= ?'; params.push(`${to} 23:59:59`); }
  if (search) {
    where += ' AND (id LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  return { where, params };
}

router.post('/', async (req, res) => {
  const db = getDb();
  const { items, customer_name, customer_email, payment_method, notes, user_id, discount_amount } = req.body;

  if (!items || !items.length) return res.status(400).json({ error: 'Se requieren items en el pedido' });

  const createOrder = db.transaction(() => {
    let subtotal = 0;
    const resolvedItems = items.map((item) => {
      const quantity = Number(item.quantity);
      const product = db.prepare("SELECT * FROM products WHERE id = ? AND active = 1").get(item.product_id);
      if (!product) throw new Error(`Producto ${item.product_id} no encontrado`);
      if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('Cantidad inválida');
      if (product.stock < quantity) throw new Error(`Stock insuficiente para ${product.name}`);
      const lineSubtotal = product.price * quantity;
      subtotal += lineSubtotal;
      return { product, quantity, unit_price: product.price, subtotal: lineSubtotal };
    });

    const amounts = calcAmounts(subtotal, discount_amount);
    const orderId = uuidv4();
    db.prepare(`
      INSERT INTO orders (id, user_id, customer_name, customer_email, subtotal, tax_amount, discount_amount, total, payment_method, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      user_id || null,
      customer_name || 'Cliente',
      customer_email || null,
      amounts.subtotal,
      amounts.taxAmount,
      amounts.discountAmount,
      amounts.total,
      payment_method || 'cash',
      notes || null,
    );

    const insertItem = db.prepare("INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)");
    const updateStock = db.prepare("UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?");
    const insertMovement = db.prepare("INSERT INTO stock_movements (id, product_id, type, quantity, reason, user_id) VALUES (?, ?, 'sale', ?, 'Venta orden', ?)");

    resolvedItems.forEach(({ product, quantity, unit_price, subtotal: lineSubtotal }) => {
      insertItem.run(uuidv4(), orderId, product.id, quantity, unit_price, lineSubtotal);
      updateStock.run(quantity, product.id);
      insertMovement.run(uuidv4(), product.id, quantity, user_id || null);
    });

    return db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
  });

  try {
    const order = createOrder();
    const orderItems = db.prepare(`SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?`).all(order.id);
    const payload = { ...order, items: orderItems };
    logger.info('Pedido creado', { orderId: order.id, total: order.total });
    sendOrderConfirmation(payload).catch((err) => logger.warn('No se pudo enviar email de pedido', { orderId: order.id, error: err.message }));
    res.status(201).json(payload);
  } catch (err) {
    logger.warn('Pedido rechazado', { error: err.message });
    res.status(400).json({ error: err.message });
  }
});

router.get('/', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const { limit, page, offset } = pagination(req);
  const { where, params } = orderWhere(req);
  const orders = db.prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  const total = db.prepare(`SELECT COUNT(*) as count FROM orders ${where}`).get(...params).count;
  res.json({ orders, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.get('/export.csv', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const { where, params } = orderWhere(req);
  const rows = db.prepare(`SELECT id, created_at, customer_name, customer_email, payment_method, status, total FROM orders ${where} ORDER BY created_at DESC`).all(...params);
  const headers = ['id', 'created_at', 'customer_name', 'customer_email', 'payment_method', 'status', 'total'];
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((row) => headers.map((header) => escape(row[header])).join(','))].join('\n');
  res.setHeader('content-type', 'text/csv; charset=utf-8');
  res.setHeader('content-disposition', 'attachment; filename="pedidos.csv"');
  res.send(csv);
});

router.get('/my', authenticate, (req, res) => {
  const db = getDb();
  const orders = db.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 20").all(req.user.id);
  res.json(orders);
});

router.get('/:id', authenticate, (req, res) => {
  const db = getDb();
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
  if (req.user.role !== 'admin' && order.user_id !== req.user.id) return res.status(403).json({ error: 'Acceso denegado' });
  const items = db.prepare("SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?").all(req.params.id);
  res.json({ ...order, items });
});

router.patch('/:id/status', authenticate, requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) return res.status(400).json({ error: 'Estado inválido' });
  const db = getDb();

  const changeStatus = db.transaction(() => {
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
    if (!order) return { error: 'Orden no encontrada', code: 404 };
    if (order.status === status) return { order };
    if (!VALID_TRANSITIONS[order.status]?.includes(status)) {
      return { error: `No se puede cambiar de ${order.status} a ${status}`, code: 400 };
    }

    if (status === 'cancelled') {
      const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id);
      const updateStock = db.prepare("UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?");
      const insertMovement = db.prepare("INSERT INTO stock_movements (id, product_id, type, quantity, reason, user_id) VALUES (?, ?, 'cancel_restore', ?, ?, ?)");
      items.forEach((item) => {
        updateStock.run(item.quantity, item.product_id);
        insertMovement.run(uuidv4(), item.product_id, item.quantity, `Cancelación pedido ${order.id.slice(0, 8)}`, req.user.id);
      });
    }

    db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, order.id);
    logger.info('Estado de pedido actualizado', { orderId: order.id, from: order.status, to: status, userId: req.user.id });
    return { order: { ...order, status } };
  });

  const result = changeStatus();
  if (result.error) return res.status(result.code).json({ error: result.error });
  res.json({ success: true, status: result.order.status });
});

module.exports = router;
