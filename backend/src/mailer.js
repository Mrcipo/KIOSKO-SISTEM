const logger = require('./logger');
const { getBusinessConfig } = require('./config');

function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.MAIL_FROM);
}

async function sendOrderConfirmation(order) {
  if (!order.customer_email || !isMailConfigured()) return { skipped: true };

  // La integración SMTP real queda aislada para poder reemplazarla por nodemailer
  // sin tocar el flujo de órdenes. En piloto no bloquea ventas si falla.
  logger.info('Email de confirmación omitido: transporte SMTP no inicializado', {
    orderId: order.id,
    to: order.customer_email,
    businessName: getBusinessConfig().businessName,
  });
  return { skipped: true };
}

module.exports = { sendOrderConfirmation };
