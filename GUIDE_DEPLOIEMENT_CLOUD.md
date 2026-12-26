# ☁️ GUIDE DE DÉPLOIEMENT CLOUD — merchant.ci

Ce guide explique comment installer merchant.ci sur un serveur cloud (VPS) pour qu'un commerçant puisse vendre sans avoir de PC chez lui.

---

## 🎯 Pourquoi le cloud ?

| Sur un PC chez soi | Sur un serveur cloud |
|--------------------|---------------------|
| Doit rester allumé 24h/24 | Toujours allumé |
| IP change parfois | IP fixe |
| Électricité à payer | Serveur dans le datacenter |
| Pas facile pour les clients | Accès partout, tout le temps |

---

## 💰 Coût estimé

Un petit serveur VPS suffit : **3 à 6 € / mois**

Fournisseurs recommandés : DigitalOcean, Hetzner, OVH, Scaleway, AWS Lightsail

---

## 🖥️ Étape 1 : Choisir et préparer le serveur

### Configuration minimale
- **OS** : Ubuntu 22.04 LTS (64-bit)
- **RAM** : 2 Go minimum (1 Go possible avec swap)
- **Stockage** : 25 Go SSD
- **Processeur** : 1 vCPU

### Connexion au serveur
```powershell
ssh root@IP_DU_SERVEUR
```

---

## 📦 Étape 2 : Installation automatique sur le serveur

Connectez-vous au serveur et exécutez ces commandes :

```bash
# Mettre à jour le système
apt update && apt upgrade -y

# Installer Node.js (version 18+)
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# Installer Google Chrome (nécessaire pour WhatsApp Web)
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
apt install -y ./google-chrome-stable_current_amd64.deb

# Installer les outils de build
apt install -y build-essential curl git

# Créer un utilisateur dédié (sécurité)
adduser merchant
usermod -aG sudo merchant
su - merchant
```

### Cloner le projet et installer
```bash
cd ~
# Remplacez par votre dépôt GitHub ou transfert de fichiers
git clone https://github.com/VOTRE_COMPTE/merchant-ci.git
cd merchant-ci

# Installer les dépendances
npm install

# Rendre le script exécutable
chmod +x deploy-cloud.sh
```

---

## 🚀 Étape 3 : Script de déploiement automatique

Créez le fichier `deploy-cloud.sh` sur le serveur :

```bash
#!/bin/bash
# ============================================
# merchant.ci - Déploiement Cloud
# ============================================

set -e

NOM_BOUTIQUE="Ma Boutique"
TYPE_COMMERCE="boutique_physique"
DEVISE="FCFA"
PORT=3000

echo "================================================"
echo "  merchant.ci - Déploiement Cloud"
echo "================================================"
echo ""

# 1. Initialiser la base de données
echo "[1/4] Initialisation de la base de données..."
npx tsx src/cli/index.ts init --name "$NOM_BOUTIQUE" --type "$TYPE_COMMERCE" --currency "$DEVISE"
echo "✅ Base de données initialisée"

# 2. Créer le fichier .env
echo "[2/4] Configuration de l'environnement..."
cat > .env <<EOF
PORT=$PORT
DB_PATH=./merchant.db
NODE_ENV=production
WHATSAPP_SESSION_DIR=.wwebjs_auth
EOF
echo "✅ Fichier .env créé"

# 3. Ajouter un produit d'exemple (optionnel)
echo "[3/4] Ajout d'un produit d'exemple..."
npx tsx src/cli/index.ts product add --name "Produit d'exemple" --price 1000 --stock 10 --category general 2>/dev/null || true
echo "✅ Produit d'exemple ajouté"

# 4. Construire l'application si nécessaire
echo "[4/4] Vérification de l'application..."
npx tsc --noEmit 2>/dev/null && echo "✅ TypeScript valide" || echo "⚠️  TypeScript non vérifié (continue)"

echo ""
echo "================================================"
echo "✅ Déploiement terminé !"
echo "================================================"
echo ""
echo "Pour lancer le serveur :"
echo "  npm run merchant-agent serve"
echo ""
echo "Pour lancer le bot WhatsApp :"
echo "  npx tsx src/whatsapp-bot.ts"
echo ""
echo "Scanner le QR code avec WhatsApp Business"
echo ""
```

Rendez-le exécutable :
```bash
chmod +x deploy-cloud.sh
./deploy-cloud.sh
```

---

## 🌐 Étape 4 : Configurer l'accès web et le domaine

### Option A : Accès direct par IP (simple)
Le site est accessible sur `http://IP_DU_SERVEUR:3000`

### Option B : Nom de domaine (recommandé pour vendre)
1. Achetez un domaine (ex: `votreboutique.ci`)
2. Configurez l'enregistrement DNS A pour pointer vers l'IP du serveur
3. Installez un reverse proxy (Nginx ou Caddy)

#### Avec Nginx :
```bash
apt install -y nginx
```

Créez `/etc/nginx/sites-available/merchant-ci` :
```nginx
server {
    listen 80;
    server_name votreboutique.ci www.votreboutique.ci;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/merchant-ci /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

#### SSL gratuit avec Certbot :
```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d votreboutique.ci
```

---

## 🔄 Étape 5 : Maintenir les services en permanence

Utilisez `pm2` pour garder le serveur et le bot WhatsApp toujours actifs :

```bash
npm install -g pm2
```

### Lancer le serveur API :
```bash
cd ~/merchant-ci
pm2 start "npx tsx src/cli/index.ts serve" --name merchant-api
```

### Lancer le bot WhatsApp :
```bash
pm2 start "npx tsx src/whatsapp-bot.ts" --name merchant-bot
```

### Voir les statuts :
```bash
pm2 list
pm2 logs merchant-api
pm2 logs merchant-bot
```

### Sauvegarder la configuration pm2 :
```bash
pm2 save
pm2 startup
```

---

## 📱 Étape 6 : Connecter WhatsApp Business

Le bot WhatsApp doit être scanné une seule fois :

```bash
pm2 logs merchant-bot
```

Vous verrez un code QR s'afficher. Pour le voir plus facilement :

```bash
pm2 logs merchant-bot --lines 50
```

Ou consultez le fichier QR généré : `qr-code-merchant-ci.png`

**Scan :**
1. Ouvrez WhatsApp sur le téléphone avec le numéro Business
2. Paramètres > Appareils connectés > Connecter un appareil
3. Scannez le QR code

---

## 💾 Étape 7 : Sauvegardes régulières

La base de données `merchant.db` contient toutes les données. Sauvegardez-la :

```bash
# Sauvegarde manuelle
cp merchant.db merchant.db.backup.$(date +%Y%m%d)

# Sauvegarde automatique quotidienne (crontab)
crontab -e
# Ajouter cette ligne :
0 2 * * * cp /home/merchant/merchant-ci/merchant.db /home/merchant/merchant-ci/backups/merchant.db.backup.$(date +\%Y\%m\%d)
```

---

## 🔧 Commandes utiles sur le serveur

| Commande | Action |
|----------|--------|
| `pm2 list` | Voir les services actifs |
| `pm2 logs merchant-api` | Voir les logs du serveur |
| `pm2 logs merchant-bot` | Voir les logs du bot WhatsApp |
| `pm2 restart merchant-api` | Redémarrer le serveur |
| `pm2 restart merchant-bot` | Redémarrer le bot |
| `pm2 stop all` | Tout arrêter |
| `pm2 delete all` | Tout supprimer |

---

## 📋 Résumé pour le commerçant

Une fois déployé :

1. **Le site web** est en ligne sur son domaine ou IP
2. **Le bot WhatsApp** répond aux clients sur son numéro Business
3. **Il n'a besoin d'aucun PC** chez lui
4. **Il gère tout depuis son téléphone** (WhatsApp + navigateur web)

**Coût mensuel :** ~5 € (serveur cloud)
**Revenu potentiel :** ventes de l'agent + commissions

---

## 🆘 Dépannage cloud

| Problème | Solution |
|----------|----------|
| Le bot ne se connecte pas | Vérifier que Chrome est installé, supprimer `.wwebjs_auth` et re-scanner |
| Le site ne s'affiche pas | Vérifier que pm2 tourne, ouvrir le port 3000 dans le firewall du cloud |
| Erreur de mémoire | Ajouter un swap : `fallocate -l 2G /swapfile` |
| Base de données corrompue | Restaurer depuis les backups |

---

**merchant.ci — L'assistant IA de référence pour commerçants 🇨🇮**
📞 Contact : +225 07 00 75 96 87