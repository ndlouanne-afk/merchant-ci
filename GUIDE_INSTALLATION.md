# 📖 GUIDE D'INSTALLATION — merchant.ci

Ce guide explique comment installer, configurer et lancer **merchant.ci** pour un nouveau commerçant.

---

## 📋 Prérequis

- **Node.js** v18 ou supérieur (télécharger sur https://nodejs.org)
- **Google Chrome** installé (pour le bot WhatsApp)
- Un **numéro WhatsApp Business** (pour connecter le bot)
- Un **ordinateur** avec accès internet

---

## 🚀 Étape 1 : Installation des dépendances

Ouvrez un terminal dans le dossier du projet et exécutez :

```powershell
npm install
```

Cela installe toutes les dépendances nécessaires (WhatsApp Web, base de données, intelligence artificielle, etc.).

---

## ⚙️ Étape 2 : Configuration initiale de la boutique

Initialisez la base de données et configurez votre commerce :

```powershell
npm run merchant-agent init --name "Ma Boutique" --type boutique_physique --currency FCFA
```

**Options disponibles :**
- `--name` : Nom de votre boutique (obligatoire)
- `--type` : Type de commerce : `boutique_physique`, `ecommerce`, `marche`, `food_truck`, `salon_coiffure`, `garage`, `restaurant`, `service`, `autre`
- `--currency` : Devise (par défaut : `FCFA`)

---

## 📦 Étape 3 : Ajouter des produits

Ajoutez vos produits au catalogue :

```powershell
npm run merchant-agent product add --name "Savon noir" --price 2500 --cost 1500 --stock 20 --category cosmetique
```

**Options :**
- `--name` : Nom du produit
- `--price` : Prix de vente (FCFA)
- `--cost` : Coût d'achat (FCFA)
- `--stock` : Stock initial
- `--category` : Catégorie du produit

**Vérifier le catalogue :**
```powershell
npm run merchant-agent product list
```

**Vérifier les stocks bas :**
```powershell
npm run merchant-agent product stock
```

**Valeur du stock :**
```powershell
npm run merchant-agent product value
```

---

## 🌐 Étape 4 : Lancer le serveur API & Web

Démarrez le serveur web et l'API :

```powershell
npm run merchant-agent serve
```

Le serveur démarre sur **http://localhost:3000**.

Vous pouvez accéder à l'interface web pour tester le chat et gérer votre boutique.

---

## 📱 Étape 5 : Connecter WhatsApp Business

Dans un **nouveau terminal**, lancez le bot WhatsApp :

```powershell
npx tsx src/whatsapp-bot.ts
```

Un **code QR** va s'afficher dans le terminal et un fichier `qr-code-merchant-ci.png` sera généré.

**Pour scanner :**
1. Ouvrez WhatsApp sur votre téléphone avec le numéro Business.
2. Allez dans **Paramètres** > **Appareils connectés**.
3. Cliquez sur **Connecter un appareil**.
4. Scannez le code QR affiché dans le terminal.

Une fois scanné, vous verrez : `✅ merchant.ci est connecté et actif sur WhatsApp !`

---

## 🤖 Utilisation du bot

### Pour le commerçant (sur WhatsApp Business)
Envoyez ces commandes à votre propre numéro :

| Commande | Action |
|----------|--------|
| `rapport` ou `bilan` | Rapport journalier (commandes, CA, caisse) |
| `produits` | Affiche le catalogue |
| `stock` | Vérifie les stocks bas |
| `aide` | Liste des commandes disponibles |

### Pour les clients (sur WhatsApp)
Les clients peuvent envoyer des messages au numéro Business :

| Message client | Réponse du bot |
|----------------|----------------|
| `Bonjour` | Message de bienvenue |
| `produits` ou `catalogue` | Liste des produits et prix |
| `Je peux vous payer 1800 FCFA pour un savon ?` | Négociation de prix |
| `Je veux 2 savons noir` | Enregistrement de commande |
| Note vocale | Transcription + réponse vocale |

---

## 📊 Rapports

### Via WhatsApp
Tapez `rapport` pour recevoir le rapport journalier.

### Via la ligne de commande

```powershell
# Rapport journalier
npm run merchant-agent report daily

# Insights hebdomadaires
npm run merchant-agent report weekly

# Rapport mensuel complet
npm run merchant-agent report monthly
```

---

## 🔧 Commandes utiles

| Commande | Description |
|----------|-------------|
| `npm run merchant-agent serve` | Lancer le serveur API & Web |
| `npx tsx src/whatsapp-bot.ts` | Lancer le bot WhatsApp |
| `npm run merchant-agent product list` | Lister les produits |
| `npm run merchant-agent product stock` | Voir les stocks bas |
| `npm run merchant-agent report daily` | Rapport du jour |

---

## ⚠️ Notes importantes

1. **Le bot WhatsApp doit rester connecté** : Ne fermez pas le terminal du bot pendant qu'il est en service.
2. **La session WhatsApp est persistée** : Vous n'avez besoin de scanner le QR code qu'une seule fois.
3. **La base de données** : Le fichier `merchant.db` contient toutes vos données (produits, commandes, clients). Sauvegardez-le régulièrement.
4. **Le site web** : Accessible sur http://localhost:3000. Vous pouvez aussi le mettre en ligne avec Cloudflare Tunnel.

---

## 🆘 En cas de problème

- **Le bot ne se connecte pas** : Supprimez le dossier `.wwebjs_auth` et relancez le bot pour re-scanner le QR code.
- **Erreur de port** : Le port 3000 est déjà utilisé. Arrêtez les autres processus ou changez le port : `npm run merchant-agent serve -- --port 3001`
- **Problème de base de données** : Vérifiez que le fichier `merchant.db` existe et n'est pas corrompu.

---

**merchant.ci — L'assistant IA de référence pour commerçants 🇨🇮**
📞 Contact : +225 07 00 75 96 87