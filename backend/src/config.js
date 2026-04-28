require('dotenv').config();


function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta configurar la variable de entorno ${name}`);
  }
  return value;
}

function getJwtSecret() {
  return getRequiredEnv('JWT_SECRET');
}

function getCorsOrigins() {
  const configured = process.env.CORS_ORIGINS || process.env.FRONTEND_URL;
  if (process.env.NODE_ENV === 'production' && !configured) {
    throw new Error('Falta configurar CORS_ORIGINS en producción');
  }
  const raw = configured || 'http://localhost:5173,http://localhost:3000';
  return raw.split(',').map((origin) => origin.trim()).filter(Boolean);
}

function getBusinessConfig() {
  const ivaRate = Number(process.env.IVA_RATE ?? 0.19);
  return {
    businessName: process.env.BUSINESS_NAME || 'Kiosko System',
    businessTaxId: process.env.BUSINESS_TAX_ID || '',
    ivaRate: Number.isFinite(ivaRate) && ivaRate >= 0 ? ivaRate : 0.19,
  };
}

module.exports = {
  getBusinessConfig,
  getCorsOrigins,
  getJwtSecret,
  getRequiredEnv,
};
