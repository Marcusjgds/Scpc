const express = require('express');
const router = express.Router();
const { db, getNextTicketNumber } = require('../database');
const { requireSection } = require('../middleware/auth');

// Tous les rapports staff
router.get('/', requireSection('rapports-staff'), (req, res) => {
  const rapports = db.prepare(`
    SELECT rs.*, u.username as created_by_name 
    FROM rapports_staff rs 
    LEFT JOIN users u ON rs.created_by = u.id 
    ORDER BY rs.created_at DESC
  `).all();
  res.json(rapports);
});

// Créer un rapport staff
router.post('/', requireSection('rapports-staff'), (req, res) => {
  const { nom_joueur, nom_staff, role_staff, description, preuves } = req.body;
  if (!nom_joueur || !nom_staff || !role_staff || !description) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  const ticket_number = getNextTicketNumber();

  const stmt = db.prepare(`
    INSERT INTO rapports_staff (ticket_number, nom_joueur, nom_staff, role_staff, description, preuves, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(ticket_number, nom_joueur, nom_staff, role_staff, description, preuves || null, req.user.id);
  res.json({ success: true, id: result.lastInsertRowid, ticket_number });
});

// Supprimer (fondateur uniquement)
router.delete('/:id', requireSection('rapports-staff'), (req, res) => {
  if (req.user.role !== 'fondateur' && req.user.role !== 'g-developpeur' && req.user.role !== 'administrateur') {
    return res.status(403).json({ error: 'Accès refusé' });
  }
  db.prepare('DELETE FROM rapports_staff WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
