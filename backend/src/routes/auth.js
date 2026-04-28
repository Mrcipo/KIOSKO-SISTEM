const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { getJwtSecret } = require('../config');
const { rateLimit } = require('../middleware/rateLimit');
const logger = require('../logger');

const authLimiter = rateLimit({ keyPrefix: 'auth', max: 12, windowMs: 15 * 60 * 1000 });

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'La contraseña debe incluir al menos una letra y un número.';
  return '';
}

router.post('/register', authLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Todos los campos son requeridos' });
    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ error: passwordError });

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ error: 'El email ya está registrado' });

    const hash = bcrypt.hashSync(password, 10);
    const id = uuidv4();
    db.prepare("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, 'customer')")
      .run(id, name, email, hash);

    const user = db.prepare("SELECT id, name, email, role, created_at FROM users WHERE id = ?").get(id);
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, getJwtSecret(), { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (err) {
    logger.error('Error al registrar usuario', { error: err.message });
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', authLimiter, (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email y contraseña requeridos' });

    const db = getDb();
    const user = db.prepare("SELECT * FROM users WHERE email = ? AND active = 1").get(email);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      logger.warn('Login fallido', { email });
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, getJwtSecret(), { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    logger.error('Error en login', { error: err.message });
    res.status(500).json({ error: err.message });
  }
});

router.post('/create-admin', authLimiter, authenticate, requireAdmin, (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Todos los campos son requeridos' });
    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ error: passwordError });

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ error: 'El email ya está registrado' });

    const hash = bcrypt.hashSync(password, 10);
    const id = uuidv4();
    db.prepare("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, 'admin')")
      .run(id, name, email, hash);

    const user = db.prepare("SELECT id, name, email, role, created_at FROM users WHERE id = ?").get(id);
    res.status(201).json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/users', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const users = db.prepare("SELECT id, name, email, role, created_at, active FROM users ORDER BY created_at DESC").all();
  res.json(users);
});

router.patch('/users/:id/toggle', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'No podés desactivar tu propio usuario' });
  db.prepare("UPDATE users SET active = ? WHERE id = ?").run(user.active ? 0 : 1, req.params.id);
  res.json({ success: true, active: !user.active });
});

router.get('/me', authenticate, (req, res) => {
  const db = getDb();
  const user = db.prepare("SELECT id, name, email, role, created_at FROM users WHERE id = ?").get(req.user.id);
  res.json(user);
});

module.exports = router;
