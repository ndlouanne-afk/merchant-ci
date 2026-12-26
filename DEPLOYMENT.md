# Guide de DÃ©ploiement - Dermato CI E-commerce

## ðŸ“‹ PrÃ©requis

### 1. Installer Node.js (v18+ recommandÃ©)
- **Windows** : TÃ©lÃ©chargez depuis [nodejs.org](https://nodejs.org/) â†’ LTS
- **Ou via winget** : `winget install OpenJS.NodeJS.LTS`
- **Ou via Chocolatey** : `choco install nodejs-lts`

### 2. VÃ©rifier l'installation
```bash
node --version
npm --version
```

---

## ðŸš€ Installation et DÃ©veloppement Local

```bash
# 1. Aller dans le dossier du projet
cd C:\Users\dfg\ri

# 2. Installer les dÃ©pendances
npm install

# 3. Lancer le serveur de dÃ©veloppement
npm run dev

# 4. Ouvrir http://localhost:5173 dans le navigateur
```

---

## ðŸ—ï¸ Build de Production

```bash
# GÃ©nÃ©rer les fichiers optimisÃ©s dans /dist
npm run build

# PrÃ©visualiser le build localement
npm run preview
```

---

## ðŸŒ DÃ©ploiement

### Option A : Netlify (RecommandÃ© - Gratuit)

1. **Pousser sur GitHub** :
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Dermato CI"
   git branch -M main
   git remote add origin https://github.com/VOTRE_USERNAME/dermato-ci.git
   git push -u origin main
   ```

2. **Sur Netlify** :
   - Connectez votre repo GitHub
   - Build command : `npm run build`
   - Publish directory : `dist`
   - Ajoutez les variables d'environnement (voir ci-dessous)

### Option B : Vercel

1. **Installer Vercel CLI** : `npm i -g vercel`
2. **DÃ©ployer** : `vercel --prod`
3. Configurer les variables d'environnement dans le dashboard Vercel

### Option C : Hostinger / VPS

1. **Build local** : `npm run build`
2. **Uploader le dossier `dist/`** via FTP/SFTP
3. **Configurer Nginx/Apache** pour servir les fichiers statiques + SPA fallback

---

## âš™ï¸ Variables d'Environnement Requises

CrÃ©ez un fichier `.env` Ã  la racine (ou configurez dans votre plateforme de dÃ©ploiement) :

```env
# CinetPay - Configuration Paiement Mobile Money
VITE_CINETPAY_SITE_ID=votre_site_id_cinetpay
VITE_CINETPAY_API_KEY=votre_api_key_cinetpay
VITE_CINETPAY_NOTIFY_URL=https://votre-domaine.com/api/cinetpay/webhook
VITE_CINETPAY_RETURN_URL=https://votre-domaine.com/order-success

# WhatsApp Business - NumÃ©ro au format international (sans +)
VITE_WHATSAPP_NUMBER=2250700759687

# Informations boutique
VITE_SHOP_NAME=Dermato CI
VITE_SHOP_EMAIL=contact@dermato.ci
VITE_SHOP_PHONE=+225 07 00 75 96 87
```

### Obtenir les clÃ©s CinetPay :
1. CrÃ©ez un compte sur [cinetpay.com](https://cinetpay.com)
2. Allez dans **Mon compte > IntÃ©gration API**
3. Copiez **Site ID** et **API Key**
4. Configurez l'URL de notification (webhook) : `https://votre-domaine.com/api/cinetpay/webhook`
5. Configurez l'URL de retour : `https://votre-domaine.com/order-success`

---

## ðŸ“± Configuration WhatsApp Business

1. **NumÃ©ro WhatsApp Business** : Utilisez l'API WhatsApp Business ou un numÃ©ro personnel
2. **Format** : `225XXXXXXXX` (code pays CI + 8 chiffres, sans le +)
3. **Liens profonds** : Le site utilise `https://wa.me/225XXXXXXXX?text=...` automatiquement

---

## ðŸ”§ Configuration CinetPay Webhook (Backend Requis)

âš ï¸ **Important** : Le webhook CinetPay nÃ©cessite un endpoint backend pour vÃ©rifier la signature HMAC.

### Exemple Node.js/Express (Ã  dÃ©ployer sÃ©parÃ©ment) :

```javascript
// server/webhook.js
const crypto = require('crypto');
const express = require('express');
const app = express();

app.post('/api/cinetpay/webhook', express.raw({type: 'application/json'}), (req, res) => {
  const signature = req.headers['x-cinetpay-signature'];
  const payload = req.body;
  
  // VÃ©rifier la signature HMAC-SHA256
  const expectedSignature = crypto
    .createHmac('sha256', process.env.CINETPAY_API_KEY)
    .update(payload)
    .digest('hex');
  
  if (signature !== expectedSignature) {
    return res.status(400).send('Signature invalide');
  }
  
  const data = JSON.parse(payload);
  // Traiter la commande : data.transaction_id, data.amount, data.metadata.order_id
  console.log('Paiement confirmÃ©:', data);
  
  res.status(200).send('OK');
});

app.listen(3001, () => console.log('Webhook Ã©coutant sur port 3001'));
```

---

## ðŸ“¦ Structure du Projet

```
dermato-ci/
â”œâ”€â”€ public/                 # Assets statiques
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ components/         # Composants rÃ©utilisables
â”‚   â”‚   â”œâ”€â”€ Header.jsx
â”‚   â”‚   â”œâ”€â”€ Footer.jsx
â”‚   â”‚   â””â”€â”€ ProductCard.jsx
â”‚   â”œâ”€â”€ context/
â”‚   â”‚   â””â”€â”€ CartContext.jsx # Ã‰tat panier + localStorage
â”‚   â”œâ”€â”€ data/
â”‚   â”‚   â””â”€â”€ products.js     # Catalogue produits (6 produits)
â”‚   â”œâ”€â”€ pages/
â”‚   â”‚   â”œâ”€â”€ Home.jsx
â”‚   â”‚   â”œâ”€â”€ Catalog.jsx
â”‚   â”‚   â”œâ”€â”€ Product.jsx
â”‚   â”‚   â”œâ”€â”€ Cart.jsx
â”‚   â”‚   â”œâ”€â”€ Checkout.jsx
â”‚   â”‚   â””â”€â”€ OrderSuccess.jsx
â”‚   â”œâ”€â”€ App.jsx             # Routes React Router
â”‚   â”œâ”€â”€ main.jsx            # Point d'entrÃ©e
â”‚   â””â”€â”€ styles.css          # Design system complet
â”œâ”€â”€ index.html              # SEO + meta tags CI
â”œâ”€â”€ vite.config.js
â”œâ”€â”€ package.json
â””â”€â”€ DEPLOYMENT.md
```

---

## ðŸŽ¨ Personnalisation

### Couleurs (dans `src/styles.css` :root)
```css
--color-primary: #2D6A4F;      /* Vert dermato principal */
--color-primary-dark: #1B4D3E;
--color-accent: #D4A574;       /* DorÃ©/sable pour accents */
--color-background: #FAF9F6;   /* CrÃ¨me doux */
```

### Produits
Modifiez `src/data/products.js` pour ajouter/supprimer des produits.

### Livraison (dans `src/context/CartContext.jsx`)
```javascript
// Frais de livraison
ABIDJAN: 2500,        // FCFA
ABIDJAN_FREE_THRESHOLD: 50000,
INTERIOR: 3500,       // FCFA (relais pharmacies)
INTERIOR_FREE_THRESHOLD: 75000,
DIASPORA: 15000,      // FCFA (international)
```

---

## âœ… Checklist Avant Mise en Production

- [ ] Node.js 18+ installÃ©
- [ ] `npm install` rÃ©ussi
- [ ] `npm run build` sans erreurs
- [ ] Compte CinetPay crÃ©Ã© et configurÃ©
- [ ] Variables d'environnement dÃ©finies
- [ ] Webhook CinetPay dÃ©ployÃ© (backend)
- [ ] NumÃ©ro WhatsApp Business configurÃ©
- [ ] Domaine configurÃ© (HTTPS obligatoire pour CinetPay)
- [ ] Test paiement Orange Money / Moov Money / Wave
- [ ] Test flux complet : Produit â†’ Panier â†’ Paiement â†’ Confirmation
- [ ] Mentions lÃ©gales / CGV ajoutÃ©es
- [ ] Politique de confidentialitÃ© (RGPD/LOI CI)

---

## ðŸ“ž Support

- **Documentation CinetPay** : https://docs.cinetpay.com
- **WhatsApp Business API** : https://developers.facebook.com/docs/whatsapp
- **React Router** : https://reactrouter.com
- **Vite** : https://vitejs.dev

---

## ðŸ‡¨ðŸ‡® SpÃ©cificitÃ©s CÃ´te d'Ivoire IntÃ©grÃ©es

| FonctionnalitÃ© | ImplÃ©mentation |
|----------------|----------------|
| **Paiement** | CinetPay (Orange Money, Moov Money, Wave, Carte) |
| **Monnaie** | FCFA avec `Intl.NumberFormat('fr-CI')` |
| **Communication** | WhatsApp comme canal principal |
| **Livraison Abidjan** | 2 500 FCFA, gratuit â‰¥ 50 000 FCFA |
| **Livraison IntÃ©rieur** | 3 500 FCFA via relais pharmacies, gratuit â‰¥ 75 000 FCFA |
| **RÃ©glementation** | RÃ©fÃ©rences MSHP, AgrÃ©ment dermato, INCI transparent |
| **Produits** | AdaptÃ©s phototypes IV-VI, ingrÃ©dients locaux (karitÃ©, miel) |
| **Langue** | FranÃ§ais (fr-CI) |

---

**PrÃªt Ã  vendre ! ðŸŽ‰** Votre site e-commerce dermato est complet et optimisÃ© pour le marchÃ© ivoirien.