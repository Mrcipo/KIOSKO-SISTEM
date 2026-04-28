const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const uploadDir = path.join(__dirname, '../../uploads/products');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(null, true);
    return cb(new Error('Formato de imagen inválido'));
  },
});

function pagination(req, fallback = 20) {
  const limit = Math.min(Math.max(Number(req.query.limit) || fallback, 1), 200);
  const page = Math.max(Number(req.query.page) || 1, 1);
  return { limit, page, offset: (page - 1) * limit };
}

function toActive(value, fallback = 1) {
  if (value === undefined) return fallback;
  if (value === 0 || value === '0' || value === false) return 0;
  return 1;
}

function assertAdminForInactive(req, res, next) {
  const active = req.query.active ?? '1';
  if ((active === '0' || active === 'all') && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado' });
  }
  return next();
}

router.get('/', optionalAuthenticate, assertAdminForInactive, (req, res) => {
  const db = getDb();
  const { category, search, active = '1' } = req.query;
  const { limit, page, offset } = pagination(req);
  let where = 'WHERE 1=1';
  const params = [];

  if (active === '0') where += ' AND p.active = 0';
  else if (active !== 'all') where += ' AND p.active = 1';
  if (category) { where += ' AND p.category_id = ?'; params.push(category); }
  if (search) { where += ' AND p.name LIKE ?'; params.push(`%${search}%`); }

  const products = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where}
    ORDER BY p.name
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const total = db.prepare(`SELECT COUNT(*) as count FROM products p ${where}`).get(...params).count;
  res.json({ products, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.get('/categories', (req, res) => {
  const db = getDb();
  const includeInactive = req.query.active === 'all';
  const categories = db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
    ${includeInactive ? '' : 'WHERE c.active = 1'}
    GROUP BY c.id
    ORDER BY c.name
  `).all();
  res.json(categories);
});

router.post('/categories', authenticate, requireAdmin, (req, res) => {
  const { name, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'El nombre de la categoría es requerido' });
  const db = getDb();
  const existing = db.prepare("SELECT id FROM categories WHERE lower(name) = lower(?)").get(name.trim());
  if (existing) return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
  const id = uuidv4();
  db.prepare("INSERT INTO categories (id, name, description, active) VALUES (?, ?, ?, 1)")
    .run(id, name.trim(), description?.trim() || null);
  res.status(201).json(db.prepare("SELECT * FROM categories WHERE id = ?").get(id));
});

router.put('/categories/:id', authenticate, requireAdmin, (req, res) => {
  const { name, description, active } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'El nombre de la categoría es requerido' });
  const db = getDb();
  const category = db.prepare("SELECT * FROM categories WHERE id = ?").get(req.params.id);
  if (!category) return res.status(404).json({ error: 'Categoría no encontrada' });
  const duplicate = db.prepare("SELECT id FROM categories WHERE lower(name) = lower(?) AND id != ?").get(name.trim(), req.params.id);
  if (duplicate) return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
  db.prepare("UPDATE categories SET name = ?, description = ?, active = ? WHERE id = ?")
    .run(name.trim(), description?.trim() || null, toActive(active, category.active), req.params.id);
  res.json(db.prepare("SELECT * FROM categories WHERE id = ?").get(req.params.id));
});

router.delete('/categories/:id', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const category = db.prepare("SELECT * FROM categories WHERE id = ?").get(req.params.id);
  if (!category) return res.status(404).json({ error: 'Categoría no encontrada' });
  db.prepare("UPDATE categories SET active = 0 WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

router.post('/upload-image', authenticate, requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Imagen requerida' });
  res.status(201).json({ image_url: `/uploads/products/${req.file.filename}` });
});

router.get('/low-stock', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const products = db.prepare(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.stock <= p.min_stock AND p.active = 1 ORDER BY p.stock ASC`).all();
  res.json(products);
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const product = db.prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(product);
});

router.post('/', authenticate, requireAdmin, (req, res) => {
  try {
    const { name, description, price, stock, min_stock, category_id, image_url } = req.body;
    if (!name || price === undefined) return res.status(400).json({ error: 'Nombre y precio son requeridos' });
    const db = getDb();
    const id = uuidv4();
    db.prepare(`INSERT INTO products (id, name, description, price, stock, min_stock, category_id, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, name, description || null, price, stock || 0, min_stock || 5, category_id || null, image_url || null);
    const product = db.prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?").get(id);
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', authenticate, requireAdmin, (req, res) => {
  try {
    const { name, description, price, stock, min_stock, category_id, image_url, active } = req.body;
    const db = getDb();
    const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Producto no encontrado' });
    db.prepare(`UPDATE products SET name=?, description=?, price=?, stock=?, min_stock=?, category_id=?, image_url=?, active=?, updated_at=datetime('now') WHERE id=?`)
      .run(name, description, price, stock, min_stock, category_id, image_url, toActive(active, existing.active), req.params.id);
    const product = db.prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?").get(req.params.id);
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/reactivate', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const product = db.prepare("SELECT id FROM products WHERE id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
  db.prepare("UPDATE products SET active = 1, updated_at = datetime('now') WHERE id = ?").run(req.params.id);
  res.json({ success: true, active: 1 });
});

router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  db.prepare("UPDATE products SET active = 0, updated_at = datetime('now') WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
