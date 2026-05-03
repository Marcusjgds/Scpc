const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { requireSection } = require('../middleware/auth');

router.get('/', requireSection('rapports-animation'), (req, res) => {
  const rapports = db.prepare(`
    SELECT ra.*, u.username as created_by_name 
    FROM rapports_animation ra 
    LEFT JOIN users u ON ra.created_by = u.id 
    ORDER BY ra.created_at DESC
  `).all();
  res.json(rapports);
});

router.post('/', requireSection('rapports-animation'), (req, res) => {
  const { titre, description, role, prise_service, fin_service, ce_qui_a_ete_fait } = req.body;
  if (!titre || !description || !role || !prise_service || !fin_service || !ce_qui_a_ete_fait) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }

  const stmt = db.prepare(`
    INSERT INTO rapports_animation (titre, description, role, prise_service, fin_service, ce_qui_a_ete_fait, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(titre, description, role, prise_service, fin_service, ce_qui_a_ete_fait, req.user.id);
  res.json({ success: true, id: result.lastInsertRowid });
});

router.delete('/:id', requireSection('rapports-animation'), (req, res) => {
  if (req.user.role !== 'fondateur' && req.user.role !== 'g-developpeur' && req.user.role !== 'administrateur') {
    return res.status(403).json({ error: 'Accès refusé' });
  }
  db.prepare('DELETE FROM rapports_animation WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
