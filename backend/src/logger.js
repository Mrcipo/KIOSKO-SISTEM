function sanitize(meta = {}) {
  const hidden = new Set(['password', 'token', 'authorization', 'hash']);
  return Object.fromEntries(
    Object.entries(meta).filter(([key]) => !hidden.has(key.toLowerCase())),
  );
}

function log(level, message, meta) {
  const entry = {
    level,
    message,
    time: new Date().toISOString(),
    ...(meta ? { meta: sanitize(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else console.log(line);
}

module.exports = {
  info: (message, meta) => log('info', message, meta),
  warn: (message, meta) => log('warn', message, meta),
  error: (message, meta) => log('error', message, meta),
};
