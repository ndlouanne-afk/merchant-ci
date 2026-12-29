# Scénario Démo merchant.ci (2026-12-30)

## Objectif
Montrer le fonctionnement complet de l'assistant commercial IA sur WhatsApp, de l'installation à la gestion quotidienne et à l'abonnement.

## Étapes de la démo

### 1. Installation & Configuration (Commerçant)
1. **QR Scan :** Le commerçant scanne le QR code affiché dans la console (`qr-code-merchant-ci.png`).
2. **Onboarding Type :** Le commerçant envoie "CONFIGURER" (ou "TYPE").
3. **Sélection Type :** Le bot présente le menu des types. Le commerçant répond : "TYPE restaurant".
4. **Vérification :** Le bot confirme : "Votre type de commerce est maintenant défini sur : restaurant".

### 2. Parcours Client (Exemple : Restaurant)
1. **Greeting :** Un client envoie "Bonjour". Le bot répond avec le menu d'aide.
2. **Catalogue :** Le client envoie "Produits". Le bot liste les articles disponibles (ex: "Burger, Pizza, Jus").
3. **Négociation :**
   - Le client propose : "Je peux vous payer 1500 FCFA pour un Burger ?".
   - Le bot négocie (marge de 92%) et propose un prix intermédiaire.
   - Le client accepte.
4. **Commande :**
   - Le client envoie : "Je veux 1 Burger".
   - Le bot confirme et génère un ID de commande (`CMD-xxxx`).
5. **Paiement :**
   - Le client demande : "Paiement".
   - Le bot affiche les instructions Mobile Money (MTN/Orange/Wave/Moov).
   - Le client simule le transfert et envoie : "Confirme CMD-xxxx".
   - Le bot confirme le paiement.

### 3. Cycle Abonnement (Commerçant)
1. **Fin d'essai :** (Simulé) Le bot envoie l'avis de fin d'essai.
2. **Réactivation :**
   - Le commerçant envoie : "ABONNEMENT".
   - Le bot affiche les instructions de paiement.
   - Le commerçant confirme le transfert (simulé par l'admin).
   - Le bot débloque le bot.

### 4. Rapports (Commerçant)
1. **Rapport :** Le commerçant envoie "RAPPORT".
2. **Résultat :** Le bot génère le bilan de la journée (Commandes, CA).
