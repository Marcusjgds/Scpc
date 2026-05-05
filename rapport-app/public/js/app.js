// ── STATE ──
let currentUser = null;
let editingUserId = null;

const SECTION_PERMISSIONS = {
  'rapports-staff': ['fondateur','g-developpeur','administrateur','g-moderateur','moderateur-senior','moderateur','moderateur-junior'],
  'rapports-developpeur': ['fondateur','g-developpeur','developpeur'],
  'rapports-animation': ['fondateur','g-developpeur','administrateur','animateur-senior','animateur','animateur-junior'],
  'admin-users': ['fondateur']
};

const ROLE_LABELS = {
  'moderateur-junior': 'Modérateur Junior',
  'moderateur': 'Modérateur',
  'moderateur-senior': 'Modérateur Senior',
  'administrateur': 'Administrateur',
  'g-moderateur': 'G-Modérateur',
  'developpeur': 'Développeur',
  'g-developpeur': 'G-Développeur',
  'animateur': 'Animateur',
  'animateur-senior': 'Animateur Senior',
  'animateur-junior': 'Animateur Junior',
  'fondateur': 'Fondateur'
};

// ── SIDEBAR MOBILE ──
function toggleSidebar() {
  const sb = document.querySelector('.sidebar');
  const ov = document.getElementById('sidebar-overlay');
  sb.classList.toggle('open');
  ov.classList.toggle('open');
}

function closeSidebar() {
  document.querySelector('.sidebar')?.classList.remove('open');
  document.getElementById('sidebar-overlay')?.classList.remove('open');
}

// Close sidebar when a nav item is clicked on mobile
document.addEventListener('click', e => {
  if (e.target.closest('.nav-item') && window.innerWidth <= 768) {
    closeSidebar();
  }
});

// ── INIT ──
window.addEventListener('DOMContentLoaded', () => {
  checkAuth();

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && document.getElementById('login-screen').style.display !== 'none') {
      doLogin();
    }
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    }
  });
});

async function checkAuth() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const user = await res.json();
      currentUser = user;
      showApp();
    } else {
      showLogin();
    }
  } catch {
    showLogin();
  }
}

// ── AUTH ──
async function doLogin() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errDiv = document.getElementById('login-error');
  const errMsg = document.getElementById('login-error-msg');

  if (!username || !password) {
    errMsg.textContent = 'Veuillez remplir tous les champs.';
    errDiv.style.display = 'flex';
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (res.ok) {
      currentUser = data.user;
      errDiv.style.display = 'none';
      showApp();
    } else {
      errMsg.textContent = data.error || 'Erreur de connexion.';
      errDiv.style.display = 'flex';
    }
  } catch {
    errMsg.textContent = 'Erreur réseau.';
    errDiv.style.display = 'flex';
  }
}

async function doLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  currentUser = null;
  showLogin();
}

// ── SHOW/HIDE ──
function showLogin() {
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
  document.getElementById('login-error').style.display = 'none';
}

function showApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';

  // User info
  const u = currentUser;
  document.getElementById('user-name-display').textContent = u.username;
  document.getElementById('user-role-display').textContent = ROLE_LABELS[u.role] || u.role;
  document.getElementById('user-avatar').textContent = u.username[0].toUpperCase();

  const badge = document.getElementById('topbar-role-badge');
  badge.innerHTML = `<span class="role-badge role-${u.role}">${ROLE_LABELS[u.role] || u.role}</span>`;

  // Nav visibility
  const canStaff = SECTION_PERMISSIONS['rapports-staff'].includes(u.role);
  const canDev = SECTION_PERMISSIONS['rapports-developpeur'].includes(u.role);
  const canAnim = SECTION_PERMISSIONS['rapports-animation'].includes(u.role);
  const canAdmin = SECTION_PERMISSIONS['admin-users'].includes(u.role);

  document.getElementById('nav-staff-section').style.display = canStaff ? '' : 'none';
  document.getElementById('nav-dev-section').style.display = canDev ? '' : 'none';
  document.getElementById('nav-anim-section').style.display = canAnim ? '' : 'none';
  document.getElementById('nav-admin-section').style.display = canAdmin ? '' : 'none';

  showSection('dashboard');
  loadDashboard();
}

// ── NAVIGATION ──
function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const sectionMap = {
    'dashboard': 'section-dashboard',
    'profil': 'section-profil',
    'rapports-staff': 'section-rapports-staff',
    'rapports-dev': 'section-rapports-dev',
    'rapports-anim': 'section-rapports-anim',
    'admin-users': 'section-admin-users'
  };

  const titleMap = {
    'dashboard': 'Tableau de bord',
    'profil': 'Mon Profil',
    'rapports-staff': '🛡️ Rapports Staff',
    'rapports-dev': '💻 Rapports Développeur',
    'rapports-anim': '🎬 Rapports Animation',
    'admin-users': '👥 Gestion Utilisateurs'
  };

  const el = document.getElementById(sectionMap[name]);
  if (el) el.classList.add('active');
  document.getElementById('page-title').textContent = titleMap[name] || name;

  // Highlight nav
  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.getAttribute('onclick')?.includes(name)) n.classList.add('active');
  });

  if (name === 'rapports-staff') loadStaffRapports();
  if (name === 'rapports-dev') loadDevRapports();
  if (name === 'rapports-anim') loadAnimRapports();
  if (name === 'admin-users') loadUsers();
  if (name === 'profil') loadProfile();
}

// ── DASHBOARD ──
async function loadDashboard() {
  const u = currentUser;
  let staffCount = '—', devCount = '—', animCount = '—';

  if (SECTION_PERMISSIONS['rapports-staff'].includes(u.role)) {
    try {
      const r = await fetch('/api/rapports-staff');
      if (r.ok) { const d = await r.json(); staffCount = d.length; }
    } catch {}
  }
  if (SECTION_PERMISSIONS['rapports-developpeur'].includes(u.role)) {
    try {
      const r = await fetch('/api/rapports-developpeur');
      if (r.ok) { const d = await r.json(); devCount = d.length; }
    } catch {}
  }
  if (SECTION_PERMISSIONS['rapports-animation'].includes(u.role)) {
    try {
      const r = await fetch('/api/rapports-animation');
      if (r.ok) { const d = await r.json(); animCount = d.length; }
    } catch {}
  }

  document.getElementById('stat-staff').textContent = staffCount;
  document.getElementById('stat-dev').textContent = devCount;
  document.getElementById('stat-anim').textContent = animCount;
}

// ── STAFF RAPPORTS ──
async function loadStaffRapports() {
  const tbody = document.getElementById('staff-table-body');
  tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><p>Chargement...</p></div></td></tr>';

  try {
    const res = await fetch('/api/rapports-staff');
    if (!res.ok) { tbody.innerHTML = errorRow(8); return; }
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">📂</div><p>Aucun rapport pour l'instant</p></div></td></tr>`;
      return;
    }

    const canDel = ['fondateur','g-developpeur','administrateur'].includes(currentUser.role);

    tbody.innerHTML = data.map(r => `
      <tr>
        <td><span class="ticket-number">#${r.ticket_number}</span></td>
        <td><strong>${esc(r.nom_joueur)}</strong></td>
        <td>${esc(r.nom_staff)}</td>
        <td><span class="role-badge role-${r.role_staff}">${ROLE_LABELS[r.role_staff] || r.role_staff}</span></td>
        <td><div class="rapport-detail">${esc(r.description)}</div></td>
        <td>${r.preuves ? `<a href="${esc(r.preuves)}" target="_blank" style="color:var(--accent);font-size:12px">🔗 Voir</a>` : '<span style="color:var(--text-muted);font-size:12px">Aucune</span>'}</td>
        <td style="font-size:12px;color:var(--text-secondary)">${fmtDate(r.created_at)}</td>
        <td>${canDel ? `<button class="btn btn-danger btn-sm" onclick="deleteStaff(${r.id})">🗑️</button>` : ''}</td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = errorRow(8);
  }
}

async function submitStaff() {
  const joueur = document.getElementById('s-joueur').value.trim();
  const staff = document.getElementById('s-staff').value.trim();
  const role = document.getElementById('s-role').value;
  const desc = document.getElementById('s-description').value.trim();
  const preuves = document.getElementById('s-preuves').value.trim();

  if (!joueur || !staff || !role || !desc) { toast('Veuillez remplir tous les champs obligatoires.', 'error'); return; }

  try {
    const res = await fetch('/api/rapports-staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nom_joueur: joueur, nom_staff: staff, role_staff: role, description: desc, preuves })
    });
    const data = await res.json();
    if (res.ok) {
      toast(`✅ Rapport créé — Ticket #${data.ticket_number}`, 'success');
      closeModal('modal-staff');
      clearForm(['s-joueur','s-staff','s-description','s-preuves']);
      document.getElementById('s-role').value = '';
      loadStaffRapports();
      loadDashboard();
    } else {
      toast(data.error || 'Erreur', 'error');
    }
  } catch { toast('Erreur réseau', 'error'); }
}

async function deleteStaff(id) {
  if (!confirm('Supprimer ce rapport ?')) return;
  const res = await fetch(`/api/rapports-staff/${id}`, { method: 'DELETE' });
  if (res.ok) { toast('Rapport supprimé', 'info'); loadStaffRapports(); loadDashboard(); }
}

// ── DEV RAPPORTS ──
async function loadDevRapports() {
  const tbody = document.getElementById('dev-table-body');
  tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><p>Chargement...</p></div></td></tr>';

  try {
    const res = await fetch('/api/rapports-developpeur');
    if (!res.ok) { tbody.innerHTML = errorRow(9); return; }
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-icon">📂</div><p>Aucun rapport</p></div></td></tr>`;
      return;
    }

    const canDel = ['fondateur','g-developpeur'].includes(currentUser.role);

    tbody.innerHTML = data.map(r => `
      <tr>
        <td><strong>${esc(r.titre)}</strong></td>
        <td><div class="rapport-detail">${esc(r.description)}</div></td>
        <td><span class="role-badge role-${r.role}">${ROLE_LABELS[r.role] || r.role}</span></td>
        <td><span class="time-range">🕐 ${r.prise_service}</span></td>
        <td><span class="time-range">🏁 ${r.fin_service}</span></td>
        <td><div class="rapport-detail">${esc(r.ce_qui_a_ete_fait)}</div></td>
        <td style="font-size:12px;color:var(--text-secondary)">${esc(r.created_by_name || '—')}</td>
        <td style="font-size:12px;color:var(--text-secondary)">${fmtDate(r.created_at)}</td>
        <td>${canDel ? `<button class="btn btn-danger btn-sm" onclick="deleteDev(${r.id})">🗑️</button>` : ''}</td>
      </tr>
    `).join('');
  } catch { tbody.innerHTML = errorRow(9); }
}

async function submitDev() {
  const titre = document.getElementById('d-titre').value.trim();
  const desc = document.getElementById('d-description').value.trim();
  const role = document.getElementById('d-role').value;
  const prise = document.getElementById('d-prise').value;
  const fin = document.getElementById('d-fin').value;
  const fait = document.getElementById('d-fait').value.trim();

  if (!titre || !desc || !role || !prise || !fin || !fait) { toast('Veuillez remplir tous les champs.', 'error'); return; }

  try {
    const res = await fetch('/api/rapports-developpeur', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titre, description: desc, role, prise_service: prise, fin_service: fin, ce_qui_a_ete_fait: fait })
    });
    const data = await res.json();
    if (res.ok) {
      toast('✅ Rapport développeur créé', 'success');
      closeModal('modal-dev');
      clearForm(['d-titre','d-description','d-prise','d-fin','d-fait']);
      document.getElementById('d-role').value = '';
      loadDevRapports(); loadDashboard();
    } else { toast(data.error || 'Erreur', 'error'); }
  } catch { toast('Erreur réseau', 'error'); }
}

async function deleteDev(id) {
  if (!confirm('Supprimer ce rapport ?')) return;
  const res = await fetch(`/api/rapports-developpeur/${id}`, { method: 'DELETE' });
  if (res.ok) { toast('Rapport supprimé', 'info'); loadDevRapports(); loadDashboard(); }
}

// ── ANIM RAPPORTS ──
async function loadAnimRapports() {
  const tbody = document.getElementById('anim-table-body');
  tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><p>Chargement...</p></div></td></tr>';

  try {
    const res = await fetch('/api/rapports-animation');
    if (!res.ok) { tbody.innerHTML = errorRow(9); return; }
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-icon">📂</div><p>Aucun rapport</p></div></td></tr>`;
      return;
    }

    const canDel = ['fondateur','g-developpeur','administrateur'].includes(currentUser.role);

    tbody.innerHTML = data.map(r => `
      <tr>
        <td><strong>${esc(r.titre)}</strong></td>
        <td><div class="rapport-detail">${esc(r.description)}</div></td>
        <td><span class="role-badge role-${r.role}">${ROLE_LABELS[r.role] || r.role}</span></td>
        <td><span class="time-range">🕐 ${r.prise_service}</span></td>
        <td><span class="time-range">🏁 ${r.fin_service}</span></td>
        <td><div class="rapport-detail">${esc(r.ce_qui_a_ete_fait)}</div></td>
        <td style="font-size:12px;color:var(--text-secondary)">${esc(r.created_by_name || '—')}</td>
        <td style="font-size:12px;color:var(--text-secondary)">${fmtDate(r.created_at)}</td>
        <td>${canDel ? `<button class="btn btn-danger btn-sm" onclick="deleteAnim(${r.id})">🗑️</button>` : ''}</td>
      </tr>
    `).join('');
  } catch { tbody.innerHTML = errorRow(9); }
}

async function submitAnim() {
  const titre = document.getElementById('a-titre').value.trim();
  const desc = document.getElementById('a-description').value.trim();
  const role = document.getElementById('a-role').value;
  const prise = document.getElementById('a-prise').value;
  const fin = document.getElementById('a-fin').value;
  const fait = document.getElementById('a-fait').value.trim();

  if (!titre || !desc || !role || !prise || !fin || !fait) { toast('Veuillez remplir tous les champs.', 'error'); return; }

  try {
    const res = await fetch('/api/rapports-animation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titre, description: desc, role, prise_service: prise, fin_service: fin, ce_qui_a_ete_fait: fait })
    });
    const data = await res.json();
    if (res.ok) {
      toast('✅ Rapport animation créé', 'success');
      closeModal('modal-anim');
      clearForm(['a-titre','a-description','a-prise','a-fin','a-fait']);
      document.getElementById('a-role').value = '';
      loadAnimRapports(); loadDashboard();
    } else { toast(data.error || 'Erreur', 'error'); }
  } catch { toast('Erreur réseau', 'error'); }
}

async function deleteAnim(id) {
  if (!confirm('Supprimer ce rapport ?')) return;
  const res = await fetch(`/api/rapports-animation/${id}`, { method: 'DELETE' });
  if (res.ok) { toast('Rapport supprimé', 'info'); loadAnimRapports(); loadDashboard(); }
}

// ── USERS ──
async function loadUsers() {
  const tbody = document.getElementById('users-table-body');
  tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>Chargement...</p></div></td></tr>';

  try {
    const res = await fetch('/api/users');
    if (!res.ok) { tbody.innerHTML = errorRow(5); return; }
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">👤</div><p>Aucun utilisateur</p></div></td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(u => `
      <tr>
        <td style="color:var(--text-muted);font-size:12px">#${u.id}</td>
        <td><strong>${esc(u.username)}</strong></td>
        <td><span class="role-badge role-${u.role}">${ROLE_LABELS[u.role] || u.role}</span></td>
        <td style="font-size:12px;color:var(--text-secondary)">${fmtDate(u.created_at)}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-ghost btn-sm" onclick="openEditUser(${u.id},'${esc(u.username)}','${u.role}')">✏️</button>
            ${u.username !== 'fondateur' ? `<button class="btn btn-danger btn-sm" onclick="deleteUser(${u.id})">🗑️</button>` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  } catch { tbody.innerHTML = errorRow(5); }
}

async function submitUser() {
  const username = document.getElementById('u-username').value.trim();
  const password = document.getElementById('u-password').value;
  const role = document.getElementById('u-role').value;

  if (!role) { toast('Veuillez sélectionner un rôle.', 'error'); return; }
  if (!username) { toast('Nom d\'utilisateur requis.', 'error'); return; }

  if (editingUserId) {
    // Modification
    const body = { username, role };
    if (password) body.password = password;

    const res = await fetch(`/api/users/${editingUserId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (res.ok) {
      toast('✅ Utilisateur modifié', 'success');
      closeModal('modal-user');
      clearForm(['u-username','u-password']);
      document.getElementById('u-role').value = '';
      editingUserId = null;
      loadUsers();
    } else { toast(data.error || 'Erreur', 'error'); }
  } else {
    // Création
    if (!password) { toast('Mot de passe requis.', 'error'); return; }

    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, role })
    });
    const data = await res.json();
    if (res.ok) {
      toast(`✅ Compte "${username}" créé`, 'success');
      closeModal('modal-user');
      clearForm(['u-username','u-password']);
      document.getElementById('u-role').value = '';
      loadUsers();
    } else { toast(data.error || 'Erreur', 'error'); }
  }
}

function openEditUser(id, username, role) {
  editingUserId = id;
  document.getElementById('modal-user-title').textContent = '✏️ Modifier le compte';
  document.getElementById('btn-save-user').textContent = '💾 Enregistrer';
  document.getElementById('u-pwd-hint').textContent = '(laisser vide = inchangé)';
  document.getElementById('u-username').value = username;
  document.getElementById('u-password').value = '';
  document.getElementById('u-role').value = role;
  openModal('modal-user');
}

async function deleteUser(id) {
  if (!confirm('Supprimer cet utilisateur ?')) return;
  const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
  if (res.ok) { toast('Utilisateur supprimé', 'info'); loadUsers(); }
}

// ── PROFILE ──
const ROLE_CLEARANCE = {
  'moderateur-junior': { level: 1, division: 'Sécurité / Staff',    color: 'rouge'  },
  'moderateur':        { level: 2, division: 'Sécurité / Staff',    color: 'rouge'  },
  'moderateur-senior': { level: 3, division: 'Sécurité / Staff',    color: 'rouge'  },
  'g-moderateur':      { level: 4, division: 'Sécurité / Staff',    color: 'rouge'  },
  'administrateur':    { level: 4, division: 'Administration',       color: 'rouge'  },
  'animateur-junior':  { level: 1, division: 'Animation / Événements', color: 'orange' },
  'animateur':         { level: 2, division: 'Animation / Événements', color: 'orange' },
  'animateur-senior':  { level: 3, division: 'Animation / Événements', color: 'orange' },
  'developpeur':       { level: 3, division: 'Ingénierie / Dev',    color: 'violet' },
  'g-developpeur':     { level: 5, division: 'Commandement',         color: 'omni'   },
  'fondateur':         { level: 5, division: 'O5 / Fondation',       color: 'jaune'  },
};

const CLEARANCE_LABELS = ['', 'NIVEAU 1 — RESTREINT', 'NIVEAU 2 — CONFIDENTIEL', 'NIVEAU 3 — SECRET', 'NIVEAU 4 — TOP SECRET', 'NIVEAU 5 — OMNI'];

function loadProfile() {
  const u = currentUser;
  const info = ROLE_CLEARANCE[u.role] || { level: 1, division: 'Non défini', color: 'omni' };

  document.getElementById('profile-avatar-large').textContent = u.username[0].toUpperCase();
  document.getElementById('profile-username').textContent = u.username.toUpperCase();
  document.getElementById('pf-username').textContent = u.username;
  document.getElementById('pf-role').textContent = ROLE_LABELS[u.role] || u.role;
  document.getElementById('pf-division').textContent = info.division;

  const badge = document.getElementById('profile-role-badge');
  badge.className = `role-badge role-${u.role}`;
  badge.textContent = ROLE_LABELS[u.role] || u.role;

  // Accreditation bar
  const blocks = document.querySelectorAll('#accred-bar .accred-block');
  blocks.forEach((b, i) => {
    b.className = 'accred-block';
    if (i < info.level) b.classList.add(`active-${info.color}`);
  });

  document.getElementById('clearance-badge').textContent = CLEARANCE_LABELS[info.level] || 'NIVEAU INCONNU';

  // Access list
  const accessList = document.getElementById('profile-access-list');
  const sections = [
    { key: 'rapports-staff',       label: '🛡️ Rapports Staff',       perm: 'rapports-staff' },
    { key: 'rapports-developpeur', label: '💻 Rapports Développeur', perm: 'rapports-developpeur' },
    { key: 'rapports-animation',   label: '🎬 Rapports Animation',   perm: 'rapports-animation' },
    { key: 'admin-users',          label: '👥 Gestion Utilisateurs', perm: 'admin-users' },
  ];

  accessList.innerHTML = sections.map(s => {
    const hasAccess = SECTION_PERMISSIONS[s.perm]?.includes(u.role);
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--bg-input);border-radius:2px;border:1px solid var(--border)">
        <span style="font-size:13px">${s.label}</span>
        <span style="font-family:'Share Tech Mono',monospace;font-size:11px;letter-spacing:1px;color:${hasAccess ? '#6ab04c' : '#c0392b'}">
          ${hasAccess ? '✔ AUTORISÉ' : '✘ REFUSÉ'}
        </span>
      </div>`;
  }).join('');
}

// ── HELPERS ──
function openModal(id) {
  if (id === 'modal-user' && !editingUserId) {
    document.getElementById('modal-user-title').textContent = '👤 Créer un compte';
    document.getElementById('btn-save-user').textContent = '✅ Créer le compte';
    document.getElementById('u-pwd-hint').textContent = '(min. 6 caractères)';
    clearForm(['u-username','u-password']);
    document.getElementById('u-role').value = '';
  }
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'modal-user') editingUserId = null;
}

function toast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  t.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return d.toLocaleDateString('fr-FR', { day:'2-digit', month:'2-digit', year:'numeric' })
    + ' ' + d.toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });
}

function clearForm(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function errorRow(cols) {
  return `<tr><td colspan="${cols}"><div class="empty-state"><div class="empty-icon">⚠️</div><p>Erreur de chargement ou accès refusé</p></div></td></tr>`;
}

// Close modal on overlay click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
    editingUserId = null;
  }
});
