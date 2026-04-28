const moneyFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const fmt = (n = 0) => moneyFormatter.format(Number(n) || 0);

export const fmtDate = (value, options = {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}) => {
  const date = toDate(value);
  return date ? new Intl.DateTimeFormat('es-CL', options).format(date) : '-';
};

export const fmtDateTime = (value) => fmtDate(value, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const fmtOrderId = (id = '') => String(id).slice(0, 8).toUpperCase();
