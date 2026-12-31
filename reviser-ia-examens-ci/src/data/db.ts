import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(process.cwd(), "data", "reviser.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  initSchema(_db);
  runMigrations(_db);
  return _db;
}

function runMigrations(db: Database.Database) {
  // Migration for existing databases created before operator/transaction_id columns
  try {
    db.exec('ALTER TABLE subscriptions ADD COLUMN operator TEXT');
  } catch (e) {}
  try {
    db.exec('ALTER TABLE subscriptions ADD COLUMN transaction_id TEXT');
  } catch (e) {}
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      level TEXT NOT NULL,
      type TEXT NOT NULL,
      text TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      points INTEGER NOT NULL,
      explanation TEXT,
      solution TEXT
    );
    CREATE TABLE IF NOT EXISTS options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id TEXT NOT NULL,
      label TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      explanation TEXT,
      FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS annales (
      id TEXT PRIMARY KEY,
      year INTEGER NOT NULL,
      subject TEXT NOT NULL,
      level TEXT NOT NULL,
      question_id TEXT NOT NULL,
      question_number INTEGER NOT NULL,
      FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS flashcards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT NOT NULL,
      subject TEXT NOT NULL,
      front TEXT NOT NULL,
      back TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL UNIQUE,
      plan TEXT NOT NULL,
      started_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      operator TEXT,
      transaction_id TEXT
    );
    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  // Seed default teacher if not exists
  try {
    const stmt = db.prepare('INSERT OR IGNORE INTO teachers (email, name, password, created_at) VALUES (?, ?, ?, ?)');
    stmt.run('prof@ropero.ci', 'Professeur Principal', 'ropero2026', new Date().toISOString());
  } catch (e) {}
}
