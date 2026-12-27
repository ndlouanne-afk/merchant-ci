# FICHE D'INSTALLATION — merchant.ci chez un commerçant

## Pour qui ?
Tout commerçant en Côte d'Ivoire (boutique, marché, food truck, salon, garage, restaurant, service) qui veut vendre et gérer son stock via WhatsApp.

## Ce dont vous avez besoin
- Un téléphone avec WhatsApp et le numéro **+225 07 00 75 96 87**
- Un PC (Windows 10/11) avec une connexion Internet
- Node.js installé (voir étape 1)

---

## Étape 1 — Installer Node.js

1. Téléchargez Node.js sur https://nodejs.org (version LTS).
2. Installez-le en laissant toutes les options par défaut.
3. Ouvrez un terminal PowerShell et tapez : `node -v` et `npm -v` pour vérifier.

---

## Étape 2 — Installer merchant.ci (automatique)

Téléchargez le fichier `installer.ps1` fourni avec merchant.ci.

Faites un clic droit sur `installer.ps1` → **Exécuter avec PowerShell**.

L'installeur va :
1. Vérifier que Node.js est présent
2. Installer toutes les dépendances (`npm install`)
3. Initialiser la base de données (`merchant.db`)
4. Créer le fichier de configuration `.env`
5. Vérifier que Google Chrome est présent (nécessaire pour WhatsApp)
6. Vous afficher un résumé de fin

---

## Étape 3 — Configurer votre boutique

Dans le dossier merchant.ci, ouvrez un terminal PowerShell et tapez :

```powershell
npx tsx src/cli/index.ts init --name "Ma Boutique" --type boutique_physique --currency FCFA
```

Remplacez "Ma Boutique" par le nom de votre commerce.

Ajoutez vos premiers produits :

```powershell
npx tsx src/cli/index.ts product add --name "Savon noir" --price 1500 --cost 900 --stock 20
npx tsx src/cli/index.ts product add --name "Riz" --price 800 --cost 500 --stock 50
```

---

## Étape 4 — Démarrer le service (toujours allumé)

merchant.ci utilise PM2 pour rester allumé en permanence, même si vous fermez le terminal.

Dans le dossier merchant.ci :

```powershell
npx pm2 start start-merchant.js --name merchant-ci
npx pm2 save
npx pm2 startup
```

- `start` : lance l'API (port 3000) et le bot WhatsApp en même temps
- `save` : mémorise la liste des processus
- `startup` : fait démarrer merchant.ci automatiquement à chaque allumage du PC

---

## Étape 5 — Lier WhatsApp

1. Le bot affiche un QR code dans le terminal (et crée le fichier `qr-code-merchant-ci.png`).
2. Ouvrez WhatsApp sur votre téléphone → Paramètres → Appareils connectés → Lier un appareil.
3. Scannez le QR code affiché.
4. Le bot affiche : `merchant.ci est connecté et actif sur WhatsApp !`

---

## ✅ Vérifier que tout fonctionne

Envoyez « **bonjour** » au **+225 07 00 75 96 87** depuis votre téléphone.

Vous devriez recevoir :
> Bonjour ! Bienvenue sur merchant.ci. Je suis votre assistant commercial virtuel.

Vérifiez aussi que le serveur répond :
```powershell
curl http://localhost:3000/health
```
Doit répondre `{"status":"ok", ...}`.

---

## 📊 Gérer votre boutique au quotidien

| Commande | Utilité |
|---|---|
| `npx tsx src/cli/index.ts product list` | Voir tous vos produits |
| `npx tsx src/cli/index.ts product stock` | Voir les produits en stock bas |
| `npx tsx src/cli/index.ts report daily` | Ventes et CA du jour |
| `npx tsx src/cli/index.ts report monthly` | Bilan du mois |
| `npx pm2 list` | Voir si merchant.ci est en ligne |
| `npx pm2 logs merchant-ci` | Voir les messages et erreurs |
| `npx pm2 restart merchant-ci` | Redémarrer le service |

---

## 💰 Abonnement

**1 500 FCFA par mois** par Mobile Money (MTN, Orange, Wave, Moov).
Lors de l'activation, suivez les instructions de paiement envoyées par WhatsApp.

---

## 🆘 Dépannage

| Problème | Solution |
|---|---|
| Le bot ne se connecte pas | Vérifiez que Chrome est installé et relancez `npx pm2 restart merchant-ci` |
| Port 3000 déjà utilisé | Fermez l'autre programme utilisant le port 3000, puis redémarrez |
| Aucun produit n'apparaît | Ajoutez des produits avec `product add` |
| Le PC redémarre et le service ne se lance pas | Relancez `npx pm2 startup` |

---

## 📞 Support

**WhatsApp :** +225 07 00 75 96 87  
**Email :** support@merchant.ci

merchant.ci — Votre boutique, toujours ouverte.
