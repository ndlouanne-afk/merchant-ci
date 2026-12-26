/**
 * Webhook CinetPay - Netlify Functions Version
 * Déployer dans netlify/functions/cinetpay-webhook.js
 */

const crypto = require('crypto');

exports.handler = async (event, context) => {
  // Seules les requêtes POST sont acceptées
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const signature = event.headers['x-cinetpay-signature'] || event.headers['X-Cinetpay-Signature'];
  const payload = event.body;

  console.log('📥 Webhook Netlify reçu:', new Date().toISOString());

  // Vérification signature HMAC-SHA256
  const CINETPAY_API_KEY = process.env.CINETPAY_API_KEY;

  if (!CINETPAY_API_KEY) {
    console.error('❌ CINETPAY_API_KEY non configurée dans Netlify');
    return { statusCode: 500, body: 'Configuration manquante' };
  }

  const expectedSignature = crypto
    .createHmac('sha256', CINETPAY_API_KEY)
    .update(payload)
    .digest('hex');

  if (!signature || !crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  )) {
    console.error('❌ Signature invalide');
    return { statusCode: 400, body: 'Signature invalide' };
  }

  // Parser les données
  let data;
  try {
    data = JSON.parse(payload);
  } catch (e) {
    console.error('❌ JSON invalide:', e.message);
    return { statusCode: 400, body: 'JSON invalide' };
  }

  const { transaction_id, status, amount, currency, metadata, customer } = data;
  const orderId = metadata?.order_id;

  if (!orderId) {
    console.error('❌ order_id manquant');
    return { statusCode: 400, body: 'order_id manquant' };
  }

  console.log(`✅ Paiement ${status} - Commande: ${orderId}, Transaction: ${transaction_id}`);

  // 🎯 VOTRE LOGIQUE MÉTIER ICI
  switch (status) {
    case 'ACCEPTED':
      // - Mettre à jour BDD commande (payée)
      // - Décrémenter stock
      // - Envoyer confirmation WhatsApp/Email/SMS
      // - Notifier pharmacien relais si intérieur
      console.log('✅ Commande payée - Traiter expédition');
      break;

    case 'REFUSED':
      // - Marquer commande échouée
      // - Notifier client + lien retry + option paiement livraison (Abidjan)
      console.log('❌ Paiement refusé - Notifier client');
      break;

    case 'PENDING':
      console.log('⏳ En attente action client Mobile Money');
      break;

    case 'CANCELLED':
      console.log('🚫 Annulé par client');
      break;
  }

  // IMPORTANT : Répondre 200 à CinetPay
  return {
    statusCode: 200,
    body: 'OK'
  };
};