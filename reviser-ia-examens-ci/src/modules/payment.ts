import { Request, Response } from 'express';
import { getDb } from '../data/db.js';

const PREMIUM_PRICE = 1500; // FCFA par mois
const CURRENCY = 'FCFA';

const OPERATORS = ['mtn', 'moov', 'orange'] as const;

export function registerPaymentRoutes(app: any) {
  // Initialiser un paiement Mobile Money
  app.post('/api/payment/initiate', (req: Request, res: Response) => {
    try {
      const { phone, operator } = req.body;

      if (!phone || !operator) {
        return res.status(400).json({ error: 'Numéro de téléphone et opérateur requis' });
      }

      if (!OPERATORS.includes(operator)) {
        return res.status(400).json({ error: 'Opérateur invalide. Choisissez mtn, moov ou orange.' });
      }

      // Nettoyer le numéro (enlever espaces, +223, etc.)
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      if (cleanPhone.length < 8) {
        return res.status(400).json({ error: 'Numéro de téléphone invalide' });
      }

      const paymentId = 'pay_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      const ussdCode = getUssdCode(operator, cleanPhone, PREMIUM_PRICE);

      res.json({
        success: true,
        paymentId,
        phone: cleanPhone,
        operator,
        amount: PREMIUM_PRICE,
        currency: CURRENCY,
        ussdCode,
        instructions: getInstructions(operator, cleanPhone),
        message: `Paiement de ${PREMIUM_PRICE} ${CURRENCY} via ${operator.toUpperCase()} Mobile Money`,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Confirmer un paiement (webhook ou saisie manuelle du code de transaction)
  app.post('/api/payment/confirm', (req: Request, res: Response) => {
    try {
      const { phone, transactionId, operator } = req.body;

      if (!phone || !transactionId || !operator) {
        return res.status(400).json({ error: 'Données de confirmation incomplètes' });
      }

      const db = getDb();
      const now = new Date();
      const startedAt = now.toISOString();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(); // +30 jours

      // Upsert subscription
      const existing = db.prepare('SELECT id FROM subscriptions WHERE phone = ?').get(phone);
      if (existing) {
        db.prepare('UPDATE subscriptions SET plan = ?, started_at = ?, expires_at = ?, operator = ?, transaction_id = ? WHERE phone = ?')
          .run('premium', startedAt, expiresAt, operator, transactionId, phone);
      } else {
        db.prepare('INSERT INTO subscriptions (phone, plan, started_at, expires_at, operator, transaction_id) VALUES (?, ?, ?, ?, ?, ?)')
          .run(phone, 'premium', startedAt, expiresAt, operator, transactionId);
      }

      res.json({
        success: true,
        message: 'Abonnement premium activé avec succès',
        phone,
        plan: 'premium',
        startedAt,
        expiresAt,
        transactionId,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vérifier le statut d'abonnement d'un utilisateur
  app.get('/api/subscription/status', (req: Request, res: Response) => {
    try {
      const { phone } = req.query;

      if (!phone) {
        return res.status(400).json({ error: 'Numéro de téléphone requis' });
      }

      const db = getDb();
      const sub = db.prepare('SELECT * FROM subscriptions WHERE phone = ?').get(phone as string) as {
        expires_at: string;
        plan: string;
        operator: string | null;
        transaction_id: string | null;
      };

      if (!sub) {
        return res.json({ active: false, plan: 'free', message: 'Aucun abonnement actif' });
      }

      const now = new Date();
      const expiresAt = new Date(sub.expires_at as string);
      const active = sub.plan === 'premium' && expiresAt > now;

      res.json({
        active,
        plan: active ? 'premium' : 'free',
        phone,
        expiresAt: sub.expires_at,
        operator: sub.operator,
        transactionId: sub.transaction_id,
        message: active ? 'Abonnement premium actif' : 'Abonnement expiré',
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Liste tous les abonnements (admin/enseignant)
  app.get('/api/subscriptions', (req: Request, res: Response) => {
    try {
      const db = getDb();
      const subscriptions = db.prepare('SELECT * FROM subscriptions ORDER BY started_at DESC LIMIT 100').all();
      res.json({ success: true, subscriptions });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });
}

function getUssdCode(operator: string, phone: string, amount: number): string {
  switch (operator) {
    case 'mtn':
      return `*156*1*${amount}*${phone}#`;
    case 'moov':
      return `*155*1*${amount}*${phone}#`;
    case 'orange':
      return `#144*${amount}*${phone}#`;
    default:
      return '';
  }
}

function getInstructions(operator: string, phone: string): string[] {
  const base = [
    `1. Ouvrez l'application de votre opérateur ${operator.toUpperCase()} Mobile Money`,
    `2. Choisissez "Payer" ou "Transfert"`,
    `3. Saisissez le montant : ${PREMIUM_PRICE} FCFA`,
    `4. Saisissez le numéro marchand : 01 23 45 67 89 (Ropero)`,
    `5. Confirmez avec votre code PIN`,
  ];

  if (operator === 'mtn') {
    base.unshift(`Ou composez directement : ${getUssdCode('mtn', phone, PREMIUM_PRICE)}`);
  } else if (operator === 'moov') {
    base.unshift(`Ou composez directement : ${getUssdCode('moov', phone, PREMIUM_PRICE)}`);
  } else if (operator === 'orange') {
    base.unshift(`Ou composez directement : ${getUssdCode('orange', phone, PREMIUM_PRICE)}`);
  }

  return base;
}

export { PREMIUM_PRICE, CURRENCY, OPERATORS };
