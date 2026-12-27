# Guide de Déploiement — merchant.ci

## Caractéristiques du service

- **Serveur API & Web** : Fastify sur le port 3000 (`src/cli/index.ts serve`)
- **Bot WhatsApp** : connecté sur le numéro +225 07 00 75 96 87 (`src/whatsapp-bot.ts`)
- **Base de données** : SQLite (`merchant.db`, multiplataforma avec sql.js)
- **Hébergement** : local (PM2) ou cloud (Docker / Render)

---

## Déploiement local (production, recommandé sur le PC)

### 1. Prérequis
- Node.js v18+
- Google Chrome (automatique pour le bot WhatsApp)
- Le numéro WhatsApp Business déjà configuré sur le téléphone

### 2. Récupérer le projet
```powershell
git clone https://github.com/ndlouanne-afk/merchant-ci.git
cd merchant-ci
npm install
```

### 3. Configuration
Créer `.env` dans la racine :
```env
PORT=3000
DB_PATH=./merchant.db
NODE_ENV=production
```
Le fichier `.env` est ignoré par git : ne jamais le committer.

### 4. Lancer en production
```powershell
# Option simple : serveur + bot dans un seul processus (PM2)
npx pm2 start start-merchant.js --name merchant-ci
npx pm2 save
npx pm2 startup
```

`start-merchant.js` lance en parallèle :
- l'API et le web (port 3000)
- le bot WhatsApp (Chrome lancé automatiquement, session persistée dans `.wwebjs_auth`)

### 5. Commandes PM2 utiles
```powershell
npx pm2 list          # statut des processus
npx pm2 logs merchant-ci   # logs en direct
npx pm2 restart merchant-ci
npx pm2 stop merchant-ci
```

Le QR code d'authentification WhatsApp n'est nécessaire qu'au premier lancement ; la session est stockée dans `.wwebjs_auth`.

### 6. Vérifier
```powershell
curl http://localhost:3000/health
# {"status":"ok","timestamp":"..."}
```

---

## Déploiement cloud (Docker)

Le repo contient un `Dockerfile` et un `docker-compose.yml` pour un hébergement avec Docker.

```powershell
docker compose up -d --build
```

- Le service écoute sur le port 3000.
- Le volume `./merchant.db` conserve les données (produits, commandes, clients).
- Le volume `./.wwebjs_auth` conserve la session WhatsApp.

> Le bot WhatsApp exige Chrome et un pilote de navigateur : vérifier que l'image Docker inclut le navigateur avant de déployer en production.

---

## Déploiement cloud (Render)

Le fichier `render.yaml` décrit le service pour Render (Blueprint). Configurer ensuite :
- le port via la variable `PORT` (Render l'injecte automatiquement) ;
- le volume persistant pour `merchant.db` ;
- la session WhatsApp persistante (`.wwebjs_auth`).

---

## Mise à jour du service

```powershell
cd C:\Users\dfg\ri
git pull
npm install
npx pm2 restart merchant-ci
```

---

## Sauvegarde

Sauvegarder régulièrement le fichier `merchant.db` (contient tous les produits, commandes et clients). C'est le seul point de sauvegade nécessaire.

---

## Contact

+225 07 00 75 96 87