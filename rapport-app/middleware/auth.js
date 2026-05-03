const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'rapport_secret_key_change_in_prod';

// Hiérarchie des rôles
const ROLE_HIERARCHY = {
  'fondateur': 100,
  'g-developpeur': 90,
  'administrateur': 80,
  'g-moderateur': 75,
  'developpeur': 70,
  'moderateur-senior': 60,
  'animateur-senior': 55,
  'moderateur': 50,
  'animateur': 45,
  'moderateur-junior': 40,
  'animateur-junior': 35
};

// Permissions d'accès aux sections
const SECTION_PERMISSIONS = {
  'rapports-staff': ['fondateur', 'g-developpeur', 'administrateur', 'g-moderateur', 'moderateur-senior', 'moderateur', 'moderateur-junior'],
  'rapports-developpeur': ['fondateur', 'g-developpeur', 'developpeur'],
  'rapports-animation': ['fondateur', 'g-developpeur', 'administrateur', 'animateur-senior', 'animateur', 'animateur-junior'],
  'admin-users': ['fondateur']
};

function requireAuth(req, res, next) {
  const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Non authentifié' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Token invalide' });
  }
}

function requireSection(section) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      const allowed = SECTION_PERMISSIONS[section] || [];
      if (!allowed.includes(req.user.role)) {
        return res.status(403).json({ error: 'Accès refusé' });
      }
      next();
    });
  };
}

function requireRole(minRole) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
      const minLevel = ROLE_HIERARCHY[minRole] || 0;
      if (userLevel < minLevel) {
        return res.status(403).json({ error: 'Permissions insuffisantes' });
      }
      next();
    });
  };
}

module.exports = { requireAuth, requireSection, requireRole, JWT_SECRET, SECTION_PERMISSIONS, ROLE_HIERARCHY };
