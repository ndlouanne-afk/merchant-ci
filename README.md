# ðŸ¤– merchant.ci â€” Solution de gestion intelligente pour commerces ðŸ‡¨ðŸ‡®

<img src="public/logo.png" alt="merchant.ci" width="200" />

> Un assistant IA professionnel qui aide les commerÃ§ants ivoiriens Ã  gÃ©rer leur boutique, stock, commandes et rapports â€” en franÃ§ais, en FCFA, sur WhatsApp et Telegram.

**âœ… Solution Ã©prouvÃ©e â€¢ âœ… Support local â€¢ âœ… Paiement Mobile Money intÃ©grÃ©**

---

## ðŸ“‹ Description

**Agent IA CommerÃ§ant** est une solution complÃ¨te d'automatisation pour les commerÃ§ants de CÃ´te d'Ivoire. Le bot fonctionne sur **Telegram** et **WhatsApp**, rÃ©pond en **franÃ§ais** et gÃ¨re :

- ðŸ“Š **Rapports quotidiens** â€” ventes, chiffre d'affaires en FCFA, stock bas
- âš ï¸ **Alertes stock bas** â€” notification automatique quand un produit est presque Ã©puisÃ©
- ðŸ“¦ **RÃ©approvisionnement automatique** â€” commandes aux fournisseurs gÃ©nÃ©rÃ©es automatiquement
- ðŸ’° **Calcul de marge/prix** â€” suggestions de prix basÃ©es sur la marge cible
- ðŸ“„ **GÃ©nÃ©ration de factures** â€” factures automatiques pour chaque commande
- ðŸ“± **Commandes WhatsApp/Telegram** â€” clients commandent directement par message
- ðŸ’³ **Paiement Mobile Money** â€” MTN, Orange, Wave, Moov

---

## ðŸš€ Installation rapide

### PrÃ©requis
- Node.js 18+ (`https://nodejs.org`)
- Un bot Telegram (via @BotFather)
- (Optionnel) WhatsApp Business API

### Ã‰tapes

1. **Cloner le projet**
   ```powershell
   git clone https://github.com/votre-repo/agent-ia-commercant.git
   cd agent-ia-commercant
   ```

2. **Installer les dÃ©pendances**
   ```powershell
   npm install
   ```

3. **Compiler**
   ```powershell
   npm run build
   ```

4. **Configurer le bot Telegram**
   ```powershell
   # Windows PowerShell
   $env:TELEGRAM_BOT_TOKEN = "VOTRE_TOKEN_ICI"
   ```

5. **DÃ©marrer le serveur**
   ```powershell
   npm run api
   ```

6. **Tester le bot**
   - Ouvrez Telegram
   - Cherchez votre bot
   - Envoyez `/start`

---

## ðŸ“± Commandes Telegram

| Commande | Description | Exemple |
|----------|-------------|---------|
| `/start` | Message de bienvenue | `/start` |
| `/commande` | Passer une commande | `/commande 1:2,3:1` (produit 1 Ã—2, produit 3 Ã—1) |
| `/rapport` | Rapport journalier | `/rapport` |
| `/stock` | Alertes stock bas | `/stock` |
| `/help` | Aide | `/help` |

---

## ðŸ“± WhatsApp (sans Business API)

Le bot peut aussi fonctionner sur **WhatsApp** sans compte Business API, grÃ¢ce au scan de QR code :

1. DÃ©marrez le serveur avec `npm run api`
2. Un QR code s'affiche dans la console
3. Scannez-le avec WhatsApp sur votre tÃ©lÃ©phone
4. Le bot est prÃªt !

**Commandes WhatsApp** (envoyez ces messages) :
- `commande 1:2,3:1` â€” Passer une commande
- `rapport` â€” Rapport journalier
- `stock` â€” Alertes stock bas

---

## ðŸ’³ Paiement Mobile Money

Le bot supporte les paiements par Mobile Money ivoiriens :

| OpÃ©rateur | Code USSD | Statut |
|-----------|-----------|--------|
| MTN Mobile Money | `*150#` | âœ… Actif |
| Orange Money | `#144#` | âœ… Actif |
| Wave | App Wave | âœ… Actif |
| Moov Money | `*155#` | âœ… Actif |

### Configuration
Dans le fichier `.env` ou variables d'environnement :
```env
MTN_MERCHANT_PHONE=0700000000
ORANGE_MERCHANT_PHONE=0700000000
WAVE_MERCHANT_PHONE=0700000000
MOOV_MERCHANT_PHONE=0700000000
```

---

## ðŸ“Š Rapport journalier (exemple)

```
ðŸ“Š Rapport Quotidien (2026-12-25)
â€¢ Commandes : 12
â€¢ Chiffre d'affaires : 145 000 FCFA
â€¢ Produits en stock bas : 3
â€¢ Nouveaux produits : 2
```

---

## ðŸª Types de commerce supportÃ©s

- Boutiques de quartier
- MarchÃ©s traditionnels
- Restaurants / Traiteurs
- Pharmacies / Parapharmacies
- Salons de coiffure
- Garages / Ateliers
- Food trucks
- Services divers

---

## ðŸ“ Structure du projet

```
src/
â”œâ”€â”€ adapters/          # Telegram, WhatsApp, SMS, Web, Mobile Money
â”œâ”€â”€ core/              # Agent, types, DB, Ã©vÃ©nements
â”œâ”€â”€ modules/           # 9 modules mÃ©tier (stock, commandes, compta, etc.)
â”œâ”€â”€ api/               # Serveur Fastify + webhooks
â””â”€â”€ cli/               # Interface ligne de commande
```

---

## ðŸ”§ Configuration avancÃ©e

### Variables d'environnement

| Variable | Description | Requis |
|----------|-------------|--------|
| `TELEGRAM_BOT_TOKEN` | Token du bot Telegram | âœ… |
| `PORT` | Port du serveur (dÃ©faut: 3000) | âŒ |
| `DB_PATH` | Chemin de la base SQLite | âŒ |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | ID compte WhatsApp Business | âŒ |
| `WHATSAPP_ACCESS_TOKEN` | Token d'accÃ¨s WhatsApp | âŒ |
| `WHATSAPP_VERIFY_TOKEN` | Token de vÃ©rification webhook | âŒ |

### Configuration du commerce

Le fichier `merchant.db` (SQLite) contient :
- Produits et stocks
- Commandes et clients
- ComptabilitÃ© et cashflow
- Configuration du business

---

## ðŸ§ª Tests

```powershell
npm run test        # Lancer les tests Vitest
npm run build       # Compiler TypeScript
```

**32 tests** passent actuellement. VÃ©rification TypeScript propre.

---

## ðŸ“ž Support

- **Email** : support@botcommercant.ci
- **WhatsApp** : +225 07 00 75 96 87
- **Telegram** : @VotreBotSupport

---

## ðŸ“„ Licence

**Licence Commerciale** â€” Voir `LICENSE.txt` pour les conditions d'utilisation.

---

## ðŸ™ Remerciements

DÃ©veloppÃ© pour les commerÃ§ants de CÃ´te d'Ivoire ðŸ‡¨ðŸ‡®

---

**Â© 2026 â€” Agent IA CommerÃ§ant. Tous droits rÃ©servÃ©s.**