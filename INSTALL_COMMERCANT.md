# Comment un commerçant obtient et installe le bot merchant.ci

Ce guide explique, étape par étape, comment un commerçant en Côte d'Ivoire (Assoubré, Abidjan, ou n'importe où ailleurs) reçoit, installe et configure ton bot WhatsApp. Il est écrit pour ta démo de demain.

---

## 1. Ce dont le commerçant a besoin

Avant de commencer, le commerçant doit avoir :

| Élément | Détail |
|---------|--------|
| **Numéro WhatsApp** | Un numéro actif (+225), idéalement un numéro dédié au commerce. |
| **Smartphone** | Avec WhatsApp installé et lié à WhatsApp Web (pour le scan du QR code). |
| **Ordinateur** (pour toi, le revendeur/installateur) | Pour héberger le bot et générer le QR code. |
| **Connexion Internet** | Stable, pour que le bot reste connecté à WhatsApp Web. |

---

## 2. Deux façons d'installer le bot

### Option A — Sur ton ordinateur (recommandé pour la démo de demain)

Tu héberges le bot sur ta machine, et le commerçant scanne le QR code avec son WhatsApp.

**Étapes :**

1. **Récupérer le projet**
   ```powershell
   git clone https://github.com/ndlouanne-afk/merchant-ci.git
   cd merchant-ci
   npm install
   ```

2. **Configurer l'environnement**
   Créer un fichier `.env` à la racine :
   ```env
   PORT=3000
   DB_PATH=./merchant.db
   NODE_ENV=production
   SHOP_NAME=Nom du Commerce
   SHOP_TYPE=boutique_physique
   ```

3. **Lancer le bot**
   ```powershell
   npx tsx src/cli/index.ts serve & npx tsx src/whatsapp-bot.ts
   ```
   Ou avec PM2 (production) :
   ```powershell
   npx pm2 start start-merchant.js --name merchant-ci
   npx pm2 save
   ```

4. **Scanner le QR code**
   - Le bot affiche un QR code dans le terminal et génère le fichier `qr-code-merchant-ci.png`.
   - Le commerçant ouvre WhatsApp sur son téléphone → **Appareils connectés** → **Lier un appareil** → scanne le QR code.
   - Une fois scanné, le bot est connecté au numéro WhatsApp du commerçant.

5. **Configurer le type de commerce**
   Le commerçant envoie "CONFIGURER" (ou "TYPE") au bot.
   Le bot répond avec le menu des types. Le commerçant répond, par exemple : `TYPE restaurant`.
   Le bot confirme : *"Votre type de commerce est maintenant défini sur : restaurant."*

### Option B — Sur un serveur cloud (Docker / Render)

Pour un commerçant qui veut le bot en permanence sans laisser son ordinateur allumé.

1. **Déploiement Docker**
   ```powershell
   docker compose up -d --build
   ```
   Le service écoute sur le port 3000. Les volumes `./merchant.db` et `./.wwebjs_auth` conservent les données et la session WhatsApp.

2. **Déploiement Render**
   Utiliser le fichier `render.yaml` (Blueprint). Configurer :
   - La variable `PORT` (injectée automatiquement par Render).
   - Un volume persistant pour `merchant.db`.
   - La session WhatsApp persistante (`.wwebjs_auth`).

3. **Le commerçant scanne le QR code**
   Une fois le serveur lancé, le QR code s'affiche dans les logs du serveur. Le commerçant le scanne comme dans l'Option A.

---

## 3. Onboarding du commerçant via WhatsApp

Une fois le bot connecté, tout se fait par WhatsApp :

| Commande du commerçant | Action du bot |
|------------------------|---------------|
| `Bonjour` / `Menu` | Affiche le menu d'aide |
| `CONFIGURER` ou `TYPE` | Présente le menu des types de commerce |
| `TYPE restaurant` | Définit le type de commerce |
| `Produits` | Liste le catalogue |
| `RAPPORT` | Génère le bilan du jour |
| `ABONNEMENT` | Gère l'abonnement (essai, renouvellement) |

**Types de commerce supportés :**
- `boutique_physique`, `ecommerce`, `marche`, `food_truck`, `salon_coiffure`, `garage`, `restaurant`, `service`, `autre`

---

## 4. Contrôle d'accès (sécurité)

Le bot ne répond qu'aux clients qui ont déjà acheté chez ce commerçant, **sauf** pour :
- Le mot-clé `ABONNEMENT` (toujours autorisé).
- Le commerçant lui-même (qui peut envoyer `TYPE <type>`, `RAPPORT`, etc.).

Cela protège le commerçant : seuls ses vrais clients interagissent avec le bot.

---

## 5. Abonnement et paiement (comment tu gagnes de l'argent)

- **Essai gratuit :** 30 jours après la première utilisation.
- **Abonnement :** 1 500 FCFA / mois par commerçant.
- **Rappels :** à J-3 et J-1 avant la fin de l'essai.
- **Fin d'essai :** le bot passe en lecture seule (le commerçant ne peut plus passer de commandes).
- **Réactivation :** le commerçant envoie `ABONNEMENT`, reçoit les instructions Mobile Money (MTN, Orange Money, Wave, Moov), effectue le transfert, et le bot est débloqué.

**Ton revenu :** chaque commerçant abonné te rapporte 1 500 FCFA par mois.

---

## 6. Checklist pour ta démo de demain (Assoubré)

1. [ ] Cloner le projet et faire `npm install`.
2. [ ] Créer le fichier `.env`.
3. [ ] Lancer le bot (`npx tsx src/cli/index.ts serve & npx tsx src/whatsapp-bot.ts`).
4. [ ] Scanner le QR code avec le téléphone du commerçant (ou ton téléphone de test).
5. [ ] Envoyer `CONFIGURER` → `TYPE restaurant` (ou le type du commerçant).
6. [ ] Tester le parcours client : `Bonjour` → `Produits` → négociation → commande → `Paiement` → Mobile Money.
7. [ ] Tester `RAPPORT` pour montrer le bilan du jour.
8. [ ] Tester `ABONNEMENT` pour montrer le paiement de réactivation.
9. [ ] Sauvegarder `merchant.db` à la fin (contient tous les produits, commandes, clients).

---

## 7. Sauvegarde et maintenance

- Sauvegarder régulièrement le fichier `merchant.db` (c'est la seule base de données, elle contient tout).
- En cas de problème de connexion WhatsApp, supprimer le dossier `.wwebjs_auth` et relancer le bot pour refaire le scan du QR code.
- Pour mettre à jour : `git pull`, `npm install`, puis redémarrer le bot.

---

## Contact

Numéro WhatsApp du bot : **+225 07 00 75 96 87**
