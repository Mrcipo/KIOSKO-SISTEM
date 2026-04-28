const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../data/kiosko.db');
const backupDir = path.join(__dirname, '../backups');

if (!fs.existsSync(dbPath)) {
  console.error(`No existe la base de datos: ${dbPath}`);
  process.exit(1);
}

fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = path.join(backupDir, `kiosko-${stamp}.db`);

fs.copyFileSync(dbPath, target);
console.log(`Backup creado: ${target}`);
