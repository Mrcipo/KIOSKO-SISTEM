const Database = require('better-sqlite3');
const path = require('path');

let db;

function getDbPath() {
  return process.env.DB_PATH || path.join(__dirname, '../../data/kiosko.db');
}

function getDb() {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(getDbPath());
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    db = new Database(getDbPath());
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function closeDb() {
  if (db) {
    db.close();
    db = undefined;
  }
}

module.exports = { getDb, closeDb };
