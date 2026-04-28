const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dbPath = path.join(os.tmpdir(), `kiosko-api-test-${process.pid}.db`);

process.env.DB_PATH = dbPath;
process.env.JWT_SECRET = 'test_secret';

const { app } = require('../src/index');
const { initDatabase } = require('../src/database/init');
const { closeDb, getDb } = require('../src/database/db');
const { resetRateLimits } = require('../src/middleware/rateLimit');
const { getJwtSecret } = require('../src/config');

let server;
let baseUrl;

function cleanDbFiles() {
  closeDb();
  for (const suffix of ['', '-shm', '-wal']) {
    try {
      fs.unlinkSync(`${dbPath}${suffix}`);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }
}

async function request(pathname, options = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...options.headers,
    },
  });

  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { response, body };
}

async function jsonRequest(pathname, method, body, token) {
  return request(pathname, {
    method,
    body: JSON.stringify(body),
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  });
}

async function login(email, password) {
  const { response, body } = await jsonRequest('/api/auth/login', 'POST', { email, password });
  assert.equal(response.status, 200);
  assert.equal(body.user.email, email);
  assert.ok(body.token);
  return body;
}

test.before(async () => {
  cleanDbFiles();
  initDatabase();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  cleanDbFiles();
});

test.beforeEach(() => {
  resetRateLimits();
});

test('health check and seeded catalog are available publicly', async () => {
  const health = await request('/api/health');
  assert.equal(health.response.status, 200);
  assert.equal(health.body.status, 'ok');

  const categories = await request('/api/products/categories');
  assert.equal(categories.response.status, 200);
  assert.ok(categories.body.length >= 4);

  const products = await request('/api/products?limit=100');
  assert.equal(products.response.status, 200);
  assert.ok(products.body.total >= 8);
  assert.ok(products.body.products.some((product) => product.name === 'Agua Mineral 500ml'));
});

test('customer registration, duplicate validation, login and profile work', async () => {
  const payload = { name: 'Cliente Test', email: 'cliente@test.com', password: 'secret123' };
  const created = await jsonRequest('/api/auth/register', 'POST', payload);
  assert.equal(created.response.status, 201);
  assert.equal(created.body.user.role, 'customer');
  assert.ok(created.body.token);

  const duplicate = await jsonRequest('/api/auth/register', 'POST', payload);
  assert.equal(duplicate.response.status, 409);

  const loggedIn = await login(payload.email, payload.password);
  const me = await request('/api/auth/me', {
    headers: { authorization: `Bearer ${loggedIn.token}` },
  });
  assert.equal(me.response.status, 200);
  assert.equal(me.body.email, payload.email);
});

test('admin-only routes reject missing and customer credentials', async () => {
  const unauthorized = await request('/api/products/low-stock');
  assert.equal(unauthorized.response.status, 401);

  const customer = await login('cliente@test.com', 'secret123');
  const forbidden = await request('/api/products/low-stock', {
    headers: { authorization: `Bearer ${customer.token}` },
  });
  assert.equal(forbidden.response.status, 403);
});

test('admin can create products and adjust stock safely', async () => {
  const admin = await login('admin@kiosko.com', 'admin123');

  const created = await jsonRequest('/api/products', 'POST', {
    name: 'Alfajor Test',
    price: 1200,
    stock: 3,
    min_stock: 5,
  }, admin.token);
  assert.equal(created.response.status, 201);
  assert.equal(created.body.name, 'Alfajor Test');
  assert.equal(created.body.stock, 3);

  const lowStock = await request('/api/products/low-stock', {
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(lowStock.response.status, 200);
  assert.ok(lowStock.body.some((product) => product.id === created.body.id));

  const adjusted = await jsonRequest('/api/stock/adjust', 'POST', {
    product_id: created.body.id,
    type: 'in',
    quantity: 7,
    reason: 'Reposicion test',
  }, admin.token);
  assert.equal(adjusted.response.status, 200);
  assert.equal(adjusted.body.stock, 10);

  const invalidAdjustment = await jsonRequest('/api/stock/adjust', 'POST', {
    product_id: created.body.id,
    type: 'out',
    quantity: 99,
  }, admin.token);
  assert.equal(invalidAdjustment.response.status, 400);
});

test('orders calculate totals, decrement stock and protect customer access', async () => {
  const admin = await login('admin@kiosko.com', 'admin123');
  const customer = await login('cliente@test.com', 'secret123');

  const product = await jsonRequest('/api/products', 'POST', {
    name: 'Gaseosa Test',
    price: 2500,
    stock: 5,
    min_stock: 2,
  }, admin.token);
  assert.equal(product.response.status, 201);

  const order = await jsonRequest('/api/orders', 'POST', {
    user_id: customer.user.id,
    customer_name: customer.user.name,
    customer_email: customer.user.email,
    payment_method: 'cash',
    items: [{ product_id: product.body.id, quantity: 2 }],
  });
  assert.equal(order.response.status, 201);
  assert.equal(order.body.subtotal, 5000);
  assert.equal(order.body.tax_amount, 950);
  assert.equal(order.body.total, 5950);
  assert.equal(order.body.items.length, 1);

  const afterSale = await request(`/api/products/${product.body.id}`);
  assert.equal(afterSale.response.status, 200);
  assert.equal(afterSale.body.stock, 3);

  const tooMany = await jsonRequest('/api/orders', 'POST', {
    items: [{ product_id: product.body.id, quantity: 99 }],
  });
  assert.equal(tooMany.response.status, 400);

  const ownOrder = await request(`/api/orders/${order.body.id}`, {
    headers: { authorization: `Bearer ${customer.token}` },
  });
  assert.equal(ownOrder.response.status, 200);
  assert.equal(ownOrder.body.id, order.body.id);

  const otherCustomer = await jsonRequest('/api/auth/register', 'POST', {
    name: 'Otro Cliente',
    email: 'otro@test.com',
    password: 'secret123',
  });
  const blockedOrder = await request(`/api/orders/${order.body.id}`, {
    headers: { authorization: `Bearer ${otherCustomer.body.token}` },
  });
  assert.equal(blockedOrder.response.status, 403);
});

test('admin order management and metrics endpoints return consistent data', async () => {
  const admin = await login('admin@kiosko.com', 'admin123');

  const orders = await request('/api/orders?limit=50', {
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(orders.response.status, 200);
  assert.ok(orders.body.total >= 1);

  const orderId = orders.body.orders[0].id;
  const invalidStatus = await jsonRequest(`/api/orders/${orderId}/status`, 'PATCH', { status: 'shipped' }, admin.token);
  assert.equal(invalidStatus.response.status, 400);

  const confirmed = await jsonRequest(`/api/orders/${orderId}/status`, 'PATCH', { status: 'confirmed' }, admin.token);
  assert.equal(confirmed.response.status, 200);
  assert.equal(confirmed.body.status, 'confirmed');

  const completed = await jsonRequest(`/api/orders/${orderId}/status`, 'PATCH', { status: 'completed' }, admin.token);
  assert.equal(completed.response.status, 200);
  assert.equal(completed.body.status, 'completed');

  for (const pathname of [
    '/api/metrics/dashboard',
    '/api/metrics/sales-chart',
    '/api/metrics/top-products',
    '/api/metrics/orders-by-status',
    '/api/metrics/category-sales',
  ]) {
    const result = await request(pathname, {
      headers: { authorization: `Bearer ${admin.token}` },
    });
    assert.equal(result.response.status, 200, pathname);
  }

  const db = getDb();
  const soldProduct = db.prepare("SELECT stock FROM products WHERE name = ?").get('Gaseosa Test');
  assert.equal(soldProduct.stock, 3);
});

test('security, inactive products, categories, users and cancel restore are production ready', async () => {
  const admin = await login('admin@kiosko.com', 'admin123');

  const weak = await jsonRequest('/api/auth/register', 'POST', {
    name: 'Clave Debil',
    email: 'debil@test.com',
    password: '1',
  });
  assert.equal(weak.response.status, 400);

  const category = await jsonRequest('/api/products/categories', 'POST', {
    name: 'Lácteos Test',
    description: 'Categoría temporal',
  }, admin.token);
  assert.equal(category.response.status, 201);

  const product = await jsonRequest('/api/products', 'POST', {
    name: 'Yogur Cancel Test',
    price: 1000,
    stock: 4,
    min_stock: 1,
    category_id: category.body.id,
  }, admin.token);
  assert.equal(product.response.status, 201);

  await request(`/api/products?active=0`, { headers: { authorization: `Bearer ${admin.token}` } });
  const deactivated = await request(`/api/products/${product.body.id}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(deactivated.response.status, 200);

  const inactive = await request('/api/products?active=0', {
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.ok(inactive.body.products.some((item) => item.id === product.body.id));

  const reactivated = await request(`/api/products/${product.body.id}/reactivate`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(reactivated.response.status, 200);

  const order = await jsonRequest('/api/orders', 'POST', {
    customer_name: 'Cancel Test',
    payment_method: 'cash',
    items: [{ product_id: product.body.id, quantity: 2 }],
  });
  assert.equal(order.response.status, 201);

  const afterSale = await request(`/api/products/${product.body.id}`);
  assert.equal(afterSale.body.stock, 2);

  const cancelled = await jsonRequest(`/api/orders/${order.body.id}/status`, 'PATCH', { status: 'cancelled' }, admin.token);
  assert.equal(cancelled.response.status, 200);

  const afterCancel = await request(`/api/products/${product.body.id}`);
  assert.equal(afterCancel.body.stock, 4);

  const cancelAgain = await jsonRequest(`/api/orders/${order.body.id}/status`, 'PATCH', { status: 'cancelled' }, admin.token);
  assert.equal(cancelAgain.response.status, 200);
  const afterSecondCancel = await request(`/api/products/${product.body.id}`);
  assert.equal(afterSecondCancel.body.stock, 4);

  const users = await request('/api/auth/users', {
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(users.response.status, 200);
  const selfToggle = await request(`/api/auth/users/${admin.user.id}/toggle`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(selfToggle.response.status, 400);

  const exported = await request('/api/orders/export.csv', {
    headers: { authorization: `Bearer ${admin.token}` },
  });
  assert.equal(exported.response.status, 200);
});

test('auth endpoints apply rate limiting', async () => {
  resetRateLimits();
  let last;
  for (let i = 0; i < 13; i += 1) {
    last = await jsonRequest('/api/auth/login', 'POST', { email: 'nadie@test.com', password: 'Password123' });
  }
  assert.equal(last.response.status, 429);
});

test('JWT secret is required by configuration', () => {
  const current = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  assert.throws(() => getJwtSecret(), /JWT_SECRET/);
  process.env.JWT_SECRET = current;
});
