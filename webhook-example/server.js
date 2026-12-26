/**
 * Webhook CinetPay - Exemple Node.js/Express
 * À déployer SÉPARÉMENT du frontend (Vercel Functions, Netlify Functions, VPS, etc.)
 *
 * IMPORTANT : Ce webhook DOIT être en HTTPS pour la production
 */

const express = require('express');
const crypto = require('crypto');
const app = express();

// Middleware pour recevoir le body brut (nécessaire pour vérifier la signature HMAC)
app.use('/api/cinetpay/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

// Configuration - À mettre dans les variables d'environnement du serveur
const CINETPAY_API_KEY = process.env.CINETPAY_API_KEY; // Votre clé API CinetPay
const CINETPAY_SITE_ID = process.env.CINETPAY_SITE_ID; // Votre Site ID Cinetpay

// Vérification signature HMAC-SHA256
function verifySignature(payload, signature) {
  if (!CINETPAY_API_KEY) {
    console.error('❌ CINETPAY_API_KEY non configurée');
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', CINETPAY_API_KEY)
    .update(payload)
    .digest('hex');

  // Comparaison en temps constant pour éviter timing attacks
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

// Webhook CinetPay
app.post('/api/cinetpay/webhook', (req, res) => {
  const signature = req.headers['x-cinetpay-signature'];
  const payload = req.body;

  console.log('📥 Webhook reçu:', new Date().toISOString());
  console.log('Signature:', signature);

  // 1. Vérifier la signature
  if (!signature || !verifySignature(payload, signature)) {
    console.error('❌ Signature invalide');
    return res.status(400).send('Signature invalide');
  }

  // 2. Parser les données
  let data;
  try {
    data = JSON.parse(payload);
  } catch (e) {
    console.error('❌ JSON invalide:', e.message);
    return res.status(400).send('JSON invalide');
  }

  console.log('✅ Données valides:', data);

  // 3. Traiter selon le statut
  const { transaction_id, status, amount, currency, metadata, customer } = data;
  const orderId = metadata?.order_id;

  if (!orderId) {
    console.error('❌ order_id manquant dans metadata');
    return res.status(400).send('order_id manquant');
  }

  switch (status) {
    case 'ACCEPTED':
      console.log(`✅ Paiement ACCEPTÉ - Commande: ${orderId}, Transaction: ${transaction_id}, Montant: ${amount} ${currency}`);

      // 🎯 ICI : Votre logique métier
      // - Mettre à jour la commande en BDD (statut: payée)
      // - Décrémenter le stock
      // - Envoyer email/SMS/WhatsApp confirmation
      // - Déclencher préparation expédition
      // - Notifier le pharmacien relais si intérieur

      // Exemple envoi WhatsApp (via API WhatsApp Business ou Twilio)
      // await sendWhatsAppConfirmation(customer.phone, orderId, amount);

      break;

    case 'REFUSED':
      console.log(`❌ Paiement REFUSÉ - Commande: ${orderId}, Raison: ${data.reason || 'Non spécifiée'}`);

      // 🎯 Logique refus
      // - Marquer commande échouée
      // - Envoyer notification client (WhatsApp/email) avec lien retry
      // - Proposer paiement à la livraison (Abidjan seulement)

      break;

    case 'PENDING':
      console.log(`⏳ Paiement EN ATTENTE - Commande: ${orderId}`);
      // Le client est redirigé vers Orange Money/Moov/Wave
      // Attendre notification finale (ACCEPTED ou REFUSED)
      break;

    case 'CANCELLED':
      console.log(`🚫 Paiement ANNULÉ - Commande: ${orderId}`);
      // Client a annulé sur l'interface Mobile Money
      break;

    default:
      console.log(`❓ Statut inconnu: ${status}`);
  }

  // 4. Répondre 200 OK à CinetPay (important !)
  res.status(200).send('OK');
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Test endpoint (pour vérifier que le webhook est accessible)
app.get('/api/cinetpay/webhook', (req, res) => {
  res.json({
    message: 'Webhook CinetPay endpoint actif',
    method: 'POST attendu',
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Webhook serveur démarré sur port ${PORT}`);
  console.log(`📡 URL webhook: https://VOTRE_DOMAINE/api/cinetpay/webhook`);
  console.log(`🔑 API Key configurée: ${CINETPAY_API_KEY ? 'OUI' : 'NON - PROBLÈME !'}`);
});

// Pour déploiement serverless (Vercel/Netlify Functions), exportez app :
// module.exports = app;