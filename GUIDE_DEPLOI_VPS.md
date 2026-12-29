# Guide : louer un VPS et déployer merchant.ci

merchant.ci = API Fastify (port 3000) + bot WhatsApp (whatsapp-web.js + Chromium).  
Il te faut un VPS avec Docker. Aucun paiement n'est effectué de mon côté — tu dois créer ton propre compte chez l'hébergeur.

---

## 1. Choisir un fournisseur VPS

Options courantes (créer un compte, ajouter un moyen de paiement, puis lancer une instance) :

- **Hetzner** (CPX11 / CX11, Allemagne, bon rapport qualité/prix)
- **DigitalOcean** (Droplet Basic, $4–6/mois)
- **OVHcloud** (VPS Start, Datacenter France — pertinent pour la Côte d'Ivoire / trafic francophone)
- **Scaleway** (Instance Develop, Paris)
- **Linode / Akamai** (Nanode, $6/mois)

**Configuration minimale recommandée :**
- 1 vCPU
- 2 Go de RAM (Chromium consomme beaucoup)
- 20–25 Go SSD
- Ubuntu 22.04 ou 24.04 LTS

---

## 2. Se connecter au VPS

Depuis ton PC (PowerShell ou Git Bash) :

```bash
ssh root@IP_DU_VPS
```

---

## 3. Installer Docker et docker-compose

Sur le VPS :

```bash
apt update && apt upgrade -y
apt install -y curl git ca-certificates gnupg

# Docker
curl -fsSL https://get.docker.com | sh
usermod -aG docker $USER
newgrp docker

# Vérifier
docker --version
docker compose version
```

---

## 4. Récupérer le code et l'environnement

```bash
git clone https://github.com/ndlouanne-afk/merchant-ci.git merchant-ci
cd merchant-ci

# Créer le .env (adapte SHOP_NAME si besoin)
cat > .env <<'EOF'
PORT=3000
DB_PATH=./merchant.db
NODE_ENV=production
SHOP_NAME=Mon Commerce
SHOP_TYPE=restaurant
MERCHANT_PHONE=+225 07 00 75 96 87
EOF
```

> Si ton dépôt est privé, utilise `git clone` avec ton token ou dépose les fichiers manuellement.

---

## 5. Ouvrir le port 3000 (pare-feu)

Sur le VPS :

```bash
ufw allow 22/tcp
ufw allow 3000/tcp
ufw enable
```

Si ton fournisseur a un pare-feu cloud (Hetzner, OVH, DigitalOcean...), ouvre aussi le port **3000** dans l'interface web.

---

## 6. Lancer merchant.ci

```bash
docker compose up -d --build
```

Vérifier que les deux conteneurs tournent :

```bash
docker compose ps
```

Tu devrais voir `merchant-ci-service` en état `Up`.

---

## 7. Accéder au dashboard et au bot

- Dashboard : `http://IP_DU_VPS:3000` (ou `https://` si tu ajoutes un nom de domaine + reverse proxy plus tard)
- Supervision : `http://IP_DU_VPS:3000/api/supervision`
- QR code WhatsApp : `http://IP_DU_VPS:3000/api/qr`

**Première fois :** le bot génère un QR code. Scanne-le avec WhatsApp sur ton téléphone (Appareils connectés → Lier un appareil). La session est conservée dans `.wwebjs_auth` grâce au volume Docker, donc le bot reste connecté après redémarrage.

Logs pour suivre le QR et l'état du bot :

```bash
docker compose logs -f
```

---

## 8. Maintenir le service en vie

`docker-compose.yml` a déjà `restart: always`, donc le bot et l'API redémarrent seuls si le VPS redémarre.

Pour redémarrer manuellement :

```bash
docker compose restart
```

Pour mettre à jour plus tard :

```bash
git pull
docker compose up -d --build
```

---

## 9. Option Render (alternative sans VPS)

Si tu préfères ne pas louer de VPS, tu peux déployer sur **Render** directement depuis GitHub. J'ai mis à jour `render.yaml` pour utiliser le `Dockerfile` (Chromium inclus).

Étapes :

1. Pousser ton code sur GitHub.
2. Créer un compte sur [render.com](https://render.com) (tu dois ajouter un moyen de paiement ; le plan gratuit suffit pour tester mais dort après 15 min d'inactivité).
3. New → Blueprint → sélectionner ton repo → Render lit `render.yaml` et lance le build.
4. Une fois déployé, aller sur `https://ton-service.onrender.com/api/qr` pour scanner le QR WhatsApp.
5. Dashboard : `https://ton-service.onrender.com`.

⚠️ **Limites Render gratuit :**
- Le service se met en veille après 15 min d'inactivité (le bot WhatsApp se déconnecte).
- Le système de fichiers est **éphémère** : si Render redémarre le conteneur, `merchant.db` et la session WhatsApp (`.wwebjs_auth`) sont perdus → il faudra re-scanner le QR et re-créer les données.
- Pour une démo à Assoubré, le VPS est **beaucoup plus fiable** (pas de mise en veille, données persistantes).

## 10. Coût estimé

Environ **4 à 7 €/mois** selon le fournisseur et la config. C'est toi qui paies directement auprès de l'hébergeur.

---

## Ce qui est déjà prêt dans le dépôt

- `Dockerfile` : Node 20 + Chromium + dépendances WhatsApp
- `docker-compose.yml` : API + bot WhatsApp, volumes `merchant.db` et `.wwebjs_auth`, `restart: always`
- `.env` : configuré (SHOP_NAME, SHOP_TYPE, MERCHANT_PHONE)
- `render.yaml` : alternative si tu préfères Render (mais VPS te donne le contrôle total)

---

## Rappel important

Le bot n'est accessible **que tant que le VPS est allumé et que `docker compose` est lancé**. Pour une démo à Assoubré, laisse le VPS running pendant toute la durée de la démo.
