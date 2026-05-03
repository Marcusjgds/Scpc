const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../database');
const { requireSection } = require('../middleware/auth');

const ROLES = [
  'moderateur-junior', 'moderateur', 'moderateur-senior',
  'administrateur', 'g-moderateur', 'developpeur',
  'g-developpeur', 'animateur', 'animateur-senior',
  'animateur-junior', 'fondateur'
];

// Liste tous les utilisateurs (fondateur only)
router.get('/', requireSection('admin-users'), (req, res) => {
  const users = db.prepare('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

// Créer un utilisateur (fondateur only)
router.post('/', requireSection('admin-users'), (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role) return res.status(400).json({ error: 'Champs manquants' });
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'Rôle invalide' });
  if (password.length < 6) return res.status(400).json({ error: 'Mot de passe trop court (min 6)' });

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) return res.status(409).json({ error: 'Nom d\'utilisateur déjà pris' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hash, role);
  res.json({ success: true, id: result.lastInsertRowid });
});

// Modifier un utilisateur
router.put('/:id', requireSection('admin-users'), (req, res) => {
  const { username, password, role } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  if (role && !ROLES.includes(role)) return res.status(400).json({ error: 'Rôle invalide' });

  const newUsername = username || user.username;
  const newRole = role || user.role;
  const newPassword = password ? bcrypt.hashSync(password, 10) : user.password;

  db.prepare('UPDATE users SET username = ?, password = ?, role = ? WHERE id = ?')
    .run(newUsername, newPassword, newRole, req.params.id);

  res.json({ success: true });
});

// Supprimer un utilisateur
router.delete('/:id', requireSection('admin-users'), (req, res) => {
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Impossible de supprimer son propre compte' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

router.get('/roles', (req, res) => {
  res.json(ROLES);
});

module.exports = router;
