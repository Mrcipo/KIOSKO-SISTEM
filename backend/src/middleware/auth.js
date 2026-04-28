const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config');

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token requerido' });
  }
  try {
    req.user = jwt.verify(header.split(' ')[1], getJwtSecret());
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido' });
  }
}

function optionalAuthenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return next();

  try {
    req.user = jwt.verify(header.split(' ')[1], getJwtSecret());
  } catch {
    req.user = null;
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado' });
  }
  next();
}

module.exports = { authenticate, optionalAuthenticate, requireAdmin };
