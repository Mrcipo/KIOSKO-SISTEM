const { getDb } = require('./db');
const bcrypt = require('bcryptjs');
const logger = require('../logger');

function initDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT DEFAULT (datetime('now')),
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 5,
      category_id TEXT,
      image_url TEXT,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      customer_name TEXT,
      customer_email TEXT,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      payment_method TEXT DEFAULT 'cash',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      type TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      reason TEXT,
      user_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  const categoryColumns = db.prepare("PRAGMA table_info(categories)").all().map((column) => column.name);
  if (!categoryColumns.includes('active')) {
    db.exec("ALTER TABLE categories ADD COLUMN active INTEGER DEFAULT 1");
  }

  const orderColumns = db.prepare("PRAGMA table_info(orders)").all().map((column) => column.name);
  if (!orderColumns.includes('subtotal')) {
    db.exec("ALTER TABLE orders ADD COLUMN subtotal REAL DEFAULT 0");
  }
  if (!orderColumns.includes('tax_amount')) {
    db.exec("ALTER TABLE orders ADD COLUMN tax_amount REAL DEFAULT 0");
  }
  if (!orderColumns.includes('discount_amount')) {
    db.exec("ALTER TABLE orders ADD COLUMN discount_amount REAL DEFAULT 0");
  }

  // Seed default admin (override ADMIN_EMAIL / ADMIN_PASSWORD outside of demos)
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@kiosko.com';
  const adminExists = db.prepare("SELECT id FROM users WHERE email = ?").get(adminEmail);
  if (!adminExists) {
    const { v4: uuidv4 } = require('uuid');
    if (!process.env.ADMIN_PASSWORD) {
      logger.warn('Admin inicial creado con la contraseña de demo; definí ADMIN_PASSWORD para un piloto real');
    }
    const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10);
    db.prepare(`INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)`)
      .run(uuidv4(), 'Administrador', adminEmail, hash, 'admin');
  }

  // Seed categories
  const catExists = db.prepare("SELECT id FROM categories LIMIT 1").get();
  if (!catExists) {
    const { v4: uuidv4 } = require('uuid');
    const cats = [
      { name: 'Bebidas', description: 'Refrescos, jugos y agua' },
      { name: 'Snacks', description: 'Papas fritas, galletas y más' },
      { name: 'Dulces', description: 'Chocolates y caramelos' },
      { name: 'Artículos', description: 'Útiles y artículos varios' },
    ];
    const insertCat = db.prepare("INSERT INTO categories (id, name, description) VALUES (?, ?, ?)");
    cats.forEach(c => insertCat.run(uuidv4(), c.name, c.description));
  }

  // Seed products
  const prodExists = db.prepare("SELECT id FROM products LIMIT 1").get();
  if (!prodExists) {
    const { v4: uuidv4 } = require('uuid');
    const categories = db.prepare("SELECT id, name FROM categories").all();
    const catMap = {};
    categories.forEach(c => catMap[c.name] = c.id);

    const products = [
      { name: 'Agua Mineral 500ml', price: 1500, stock: 50, min_stock: 10, category: 'Bebidas' },
      { name: 'Coca-Cola 350ml', price: 2000, stock: 40, min_stock: 10, category: 'Bebidas' },
      { name: 'Jugo de Naranja', price: 2500, stock: 30, min_stock: 8, category: 'Bebidas' },
      { name: 'Papas Fritas', price: 1800, stock: 25, min_stock: 5, category: 'Snacks' },
      { name: 'Galletas Surtidas', price: 1200, stock: 20, min_stock: 5, category: 'Snacks' },
      { name: 'Chocolate con Leche', price: 2200, stock: 15, min_stock: 5, category: 'Dulces' },
      { name: 'Caramelos Surtidos', price: 800, stock: 60, min_stock: 15, category: 'Dulces' },
      { name: 'Bolígrafo Azul', price: 500, stock: 3, min_stock: 10, category: 'Artículos' },
    ];

    const insertProd = db.prepare(`INSERT INTO products (id, name, price, stock, min_stock, category_id) VALUES (?, ?, ?, ?, ?, ?)`);
    products.forEach(p => insertProd.run(uuidv4(), p.name, p.price, p.stock, p.min_stock, catMap[p.category]));
  }

  console.log('Base de datos inicializada correctamente');
}

module.exports = { initDatabase };
