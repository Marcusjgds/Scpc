# 📋 RapportManager

Système de gestion des rapports pour équipes Staff / Développeur / Animation.

## 🚀 Déploiement sur Render + GitHub

### 1. Pousser sur GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/TON_USERNAME/rapport-manager.git
git push -u origin main
```

### 2. Déployer sur Render

1. Aller sur [render.com](https://render.com) → **New** → **Web Service**
2. Connecter votre dépôt GitHub
3. Render détecte automatiquement `render.yaml`
4. Cliquer **Deploy**

### 3. Variables d'environnement (Render)

| Variable | Valeur |
|----------|--------|
| `JWT_SECRET` | Auto-généré par Render |
| `NODE_ENV` | `production` |
| `DB_PATH` | `/opt/render/project/src/database.db` |

> ⚠️ **Note** : Render avec plan gratuit remet à zéro le disque à chaque déploiement. Pour une persistance des données, utilisez un plan payant ou connectez une base PostgreSQL externe.

---

## 🔑 Compte par défaut

À la première connexion :
- **Utilisateur** : `fondateur`
- **Mot de passe** : `Admin1234!`

> ⚠️ **Changez immédiatement ce mot de passe via Gestion Utilisateurs !**

---

## 👥 Rôles et accès

| Rôle | Staff | Développeur | Animation | Admin Users |
|------|-------|-------------|-----------|-------------|
| Fondateur | ✅ | ✅ | ✅ | ✅ |
| G-Développeur | ✅ | ✅ | ✅ | ❌ |
| Administrateur | ✅ | ❌ | ✅ | ❌ |
| G-Modérateur | ✅ | ❌ | ❌ | ❌ |
| Développeur | ❌ | ✅ | ❌ | ❌ |
| Modérateur Senior | ✅ | ❌ | ❌ | ❌ |
| Modérateur | ✅ | ❌ | ❌ | ❌ |
| Modérateur Junior | ✅ | ❌ | ❌ | ❌ |
| Animateur Senior | ❌ | ❌ | ✅ | ❌ |
| Animateur | ❌ | ❌ | ✅ | ❌ |
| Animateur Junior | ❌ | ❌ | ✅ | ❌ |

---

## 📁 Structure du projet

```
rapport-app/
├── server.js           # Serveur Express principal
├── database.js         # SQLite + initialisation
├── middleware/
│   └── auth.js         # JWT + permissions
├── routes/
│   ├── auth.js         # Login/logout
│   ├── rapportsStaff.js
│   ├── rapportsDev.js
│   ├── rapportsAnimation.js
│   └── users.js        # Gestion comptes (fondateur)
└── public/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

---

## 🛠️ Développement local

```bash
npm install
npm start
# → http://localhost:3000
```
