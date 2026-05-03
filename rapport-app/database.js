const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'database.db');
const db = new Database(DB_PATH);

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS rapports_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_number TEXT UNIQUE NOT NULL,
      nom_joueur TEXT NOT NULL,
      nom_staff TEXT NOT NULL,
      role_staff TEXT NOT NULL,
      description TEXT NOT NULL,
      preuves TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS rapports_developpeur (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titre TEXT NOT NULL,
      description TEXT NOT NULL,
      role TEXT NOT NULL,
      prise_service TEXT NOT NULL,
      fin_service TEXT NOT NULL,
      ce_qui_a_ete_fait TEXT NOT NULL,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS rapports_animation (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titre TEXT NOT NULL,
      description TEXT NOT NULL,
      role TEXT NOT NULL,
      prise_service TEXT NOT NULL,
      fin_service TEXT NOT NULL,
      ce_qui_a_ete_fait TEXT NOT NULL,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS ticket_counter (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      counter INTEGER DEFAULT 0
    );

    INSERT OR IGNORE INTO ticket_counter (id, counter) VALUES (1, 0);
  `);

  // Créer le compte fondateur par défaut
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get('fondateur');
  if (!existing) {
    const hash = bcrypt.hashSync('Admin1234!', 10);
    db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('fondateur', hash, 'fondateur');
    console.log('✅ Compte fondateur créé : fondateur / Admin1234!');
  }
}

function getNextTicketNumber() {
  const update = db.prepare('UPDATE ticket_counter SET counter = counter + 1 WHERE id = 1');
  const get = db.prepare('SELECT counter FROM ticket_counter WHERE id = 1');
  update.run();
  const row = get.get();
  return String(row.counter).padStart(4, '0');
}

module.exports = { db, initDB, getNextTicketNumber };
