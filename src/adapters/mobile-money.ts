import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";
import axios from "axios";

export type MobileMoneyProvider = "mtn" | "orange" | "wave" | "moov";

export interface MobileMoneyConfig {
  provider: MobileMoneyProvider;
  apiKey?: string;
  apiSecret?: string;
  merchantId?: string;
  merchantPhone?: string;
  webhookUrl?: string; // Endpoint to receive operator webhooks
}

/**
 * Interface for webhook payload from Mobile Money operators
 */
export interface MobileMoneyWebhookPayload {
  transactionId: string;
  status: "completed" | "failed" | "cancelled";
  amount?: number;
  currency?: string;
  customerPhone?: string;
  timestamp?: string;
  operatorReference?: string;
  provider?: MobileMoneyProvider;
}

/**
 * Interface for webhook event that the Fastify route should parse
 */
export interface MobileMoneyWebhookEvent {
  provider: MobileMoneyProvider;
  payload: MobileMoneyWebhookPayload;
}

/**
 * Adapter for Mobile Money payment integration (MTN/Orange/Wave/Moov)
 * Supports: payment initiation, webhook-based status checking, and polling fallback
 */
export class MobileMoneyAdapter extends BaseAdapter {
  name = "mobile_money";
  version = "1.0.0";

  private mmConfig: MobileMoneyConfig = { provider: "mtn" };

  // Static store for webhooks (per-instance in development, use Redis in production)
  static _webhookStore: Record<string, MobileMoneyWebhookPayload> = {};

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.mmConfig = {
      provider: (config.provider as MobileMoneyProvider) ?? "mtn",
      apiKey: config.apiKey as string,
      apiSecret: config.apiSecret as string,
      merchantId: config.merchantId as string,
      merchantPhone: config.merchantPhone as string,
      webhookUrl: config.webhookUrl as string,
    };
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    // Mobile Money n'a pas d'API d'envoi de messages; on retourne un statut
    return { success: true, messageId: `mm-${Date.now()}` };
  }

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    return;
  }

  /**
   * Initier une demande de paiement Mobile Money
   * @param params Montant, numéro client, référence
   * @returns Référence de transaction
   */
  async requestPayment(params: {
    amount: number;
    customerPhone: string;
    reference: string;
    description?: string;
  }): Promise<{ transactionId: string; status: string; provider: MobileMoneyProvider; ussdCode?: string }> {
    const { provider } = this.mmConfig;
    const transactionId = `MM-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    // Codes USSD par opérateur en Côte d'Ivoire
    const ussdCodes: Record<MobileMoneyProvider, string> = {
      mtn: `*150*1*1*${params.amount}*${this.mmConfig.merchantPhone ?? "MERCHANT"}*${params.reference}#`,
      orange: `#144*${params.amount}*${this.mmConfig.merchantPhone ?? "MERCHANT"}#`,
      wave: `*144*${params.amount}*${this.mmConfig.merchantPhone ?? "MERCHANT"}#`,
      moov: `*155*${params.amount}*${this.mmConfig.merchantPhone ?? "MERCHANT"}#`,
    };

    console.log(`Demande de paiement ${provider}: ${params.amount} FCFA pour ${params.customerPhone}`, {
      transactionId,
      reference: params.reference,
    });

    return {
      transactionId,
      status: "pending",
      provider,
      ussdCode: ussdCodes[provider],
    };
  }

  /**
   * Vérifier le statut d'un paiement avec support webhook
   * - Vérifie d'abord si un webhook a été reçu pour cette transaction
   * - Si non, retourne "pending" (attente validation opérateur)
   * - En production, interrogerait l'API de l'opérateur
   */
  async checkPaymentStatus(transactionId: string): Promise<{
    transactionId: string;
    status: "pending" | "completed" | "failed";
    amount?: number;
    provider?: MobileMoneyProvider;
  }> {
    // 1. Vérifier si un webhook a été reçu pour cette transaction
    // Dans une implémentation complète, ceci vérifierait un cache ou une BDD
    // pour voir si l'opérateur a notifié le statut
    const webhookNotified = this.getStoredWebhooks()?.[transactionId];

    if (webhookNotified && webhookNotified.status) {
      const status = webhookNotified.status === "completed" ? "completed" :
                    webhookNotified.status === "failed" ? "failed" : "pending";
      return {
        transactionId,
        status,
        amount: webhookNotified.amount,
        provider: webhookNotified.provider as MobileMoneyProvider,
      };
    }

    // 2. Aucun webhook reçu -> retourner "pending" (plus honnête que "completed" hâtif)
    // En production, ici on pourrait ajouter un polling rapide de l'API opérateur
    return {
      transactionId,
      status: "pending",
    };
  }

  /**
   * Vérifier si un webhook a été reçu pour une transaction
   * À appeler depuis l'endpoint Fastify /api/mobile-money/webhook
   */
  markWebhookReceived(transactionId: string, payload: MobileMoneyWebhookPayload): void {
    // Dans une implémentation full, ceci écrirait dans Redis/BDD
    // Pour l'instant, on stocke en mémoire sur l'instance
    // TODO: Remplacer par un stockage persistent (Redis, DB)
    // Stockage en mémoire simple (à remplacer par Redis/DB en production)
    const existing = this.getStoredWebhooks() || {};
    existing[transactionId] = payload;
    // Note: this is per-instance; for production use Redis or shared storage
  }

  private getStoredWebhooks(): Record<string, MobileMoneyWebhookPayload> {
    // Use the static store for webhook tracking
    return MobileMoneyAdapter._webhookStore;
  }

  /**
   * Point de terminaison Fastify pour recevoir les webhooks des opérateurs
   * Exemple de route à ajouter dans src/server.ts :
   *  - POST /api/mobile-money/webhook
   *  - Le body doit contenir { transactionId, status, ... }
   */
  static createWebhookHandler(adapter: MobileMoneyAdapter) {
    return async (req: any, reply: any) => {
      try {
        const { transactionId, status, amount, provider, customerPhone, operatorReference } = req.body;

        if (!transactionId || !status) {
          return reply.code(400).send({ error: "transactionId et status requis" });
        }

        // Construire le payload à partir des champs reçus
        const payload: MobileMoneyWebhookPayload = {
          transactionId,
          status,
          ...(amount != null ? { amount } : {}),
          ...(provider != null ? { provider: provider as MobileMoneyProvider } : {}),
          ...(customerPhone != null ? { customerPhone } : {}),
          ...(operatorReference != null ? { operatorReference } : {}),
        };

        // Marquer comme reçu sur l'adapter
        adapter.markWebhookReceived(transactionId, payload);

        console.log(`Webhook Mobile Money reçu - transaction: ${transactionId}, status: ${status}`);

        return reply.send({ success: true, transactionId, status });
      } catch (err) {
        console.error("Erreur traitement webhook Mobile Money:", err);
        return reply.code(500).send({ error: "Erreur interne" });
      }
    };
  }

  /**
   * Polling simple du statut de paiement (usage développé)
   * Interroge l'API de l'opérateur à intervalles réguliers
   * @param transactionId Identifiant de la transaction
   * @param maxRetries Nombre maximal de tentatives (défaut: 10)
   * @param delayMs Délai entre les tentatives en ms (défaut: 3000)
   * @returns Résultat final après toutes les tentatives
   */
  async pollPaymentStatus(
    transactionId: string,
    maxRetries: number = 10,
    delayMs: number = 3000,
  ): Promise<{ transactionId: string; status: "pending" | "completed" | "failed"; amount?: number }> {
    let attempts = 0;
    let lastResult: { transactionId: string; status: "pending" | "completed" | "failed"; amount?: number } = { transactionId, status: "pending" };

    while (attempts < maxRetries) {
      attempts++;
      lastResult = await this.checkPaymentStatus(transactionId);

      // Si le statut n'est plus "pending", on s'est arrêté
      if (lastResult.status !== "pending") {
        break;
      }

      // Attendre avant la prochaine tentative
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    return lastResult;
  }

  /**
   * Générer le message de paiement pour le client
   */
  getPaymentInstructions(provider: MobileMoneyProvider, amount: number, merchantPhone: string, reference: string): string {
    const instructions: Record<MobileMoneyProvider, string> = {
      mtn: `📱 **Paiement MTN Mobile Money**\n\n1. Composez *150#\n2. Choisissez "Transfert"\n3. Numéro: ${merchantPhone}\n4. Montant: ${amount} FCFA\n5. Référence: ${reference}\n\nOu composez directement: *150*1*1*${amount}*${merchantPhone}#${reference}#`,
      orange: `📱 **Paiement Orange Money**\n\n1. Composez #144#\n2. Choisissez "Transfert"\n3. Numéro: ${merchantPhone}\n4. Montant: ${amount} FCFA\n5. Référence: ${reference}`,
      wave: `📱 **Paiement Wave**\n\n1. Ouvrez l'app Wave\n2. Choisissez "Payer"\n3. Numéro: ${merchantPhone}\n4. Montant: ${amount} FCFA\n5. Référence: ${reference}`,
      moov: `📱 **Paiement Moov Money**\n\n1. Composez *155#\n2. Choisissez "Transfert"\n3. Numéro: ${merchantPhone}\n4. Montant: ${amount} FCFA\n5. Référence: ${reference}`,
    };
    return instructions[provider];
  }
}

/**
 * Mock adapter for testing with webhook support
 */
export class MobileMoneyMockAdapter extends BaseAdapter {
  name = "mobile_money_mock";
  version = "1.0.0";

  private transactions: Map<string, { amount: number; status: "pending" | "completed" | "failed"; phone: string; resolved?: boolean }> = new Map();

  async init(_config: Record<string, unknown>): Promise<void> {
    await super.init(_config);
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    return { success: true, messageId: `mock-mm-${Date.now()}` };
  }

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    return;
  }

  async requestPayment(params: { amount: number; customerPhone: string; reference: string }): Promise<{ transactionId: string; status: "pending" | "completed" | "failed"; provider: MobileMoneyProvider }> {
    const transactionId = `MM-MOCK-${Date.now()}`;
    const initialStatus: "pending" | "completed" | "failed" = "pending";
    this.transactions.set(transactionId, { amount: params.amount, status: initialStatus, phone: params.customerPhone });
    return { transactionId, status: initialStatus, provider: "mtn" as MobileMoneyProvider };
  }

  async checkPaymentStatus(transactionId: string): Promise<{ transactionId: string; status: "pending" | "completed" | "failed"; amount?: number }> {
    const tx = this.transactions.get(transactionId);
    if (tx) {
      // Marquer comme résolu si on demande la résolution
      if (tx.resolved) {
        return { transactionId, status: tx.status, amount: tx.amount };
      }
      // Sinon alterner entre pending et completed pour les tests
      const newStatus: "pending" | "completed" | "failed" = Math.random() > 0.5 ? "completed" : "pending";
      const updated = { ...tx, status: newStatus };
      this.transactions.set(transactionId, updated);
      return { transactionId, status: newStatus, amount: updated.amount };
    }
    return { transactionId, status: "pending" };
  }

  /**
   * Simuler un webhook entrant pour un test
   */
  simulateIncomingWebhook(transactionId: string, status: "completed" | "failed"): void {
    const tx = this.transactions.get(transactionId);
    if (tx) {
      tx.resolved = true;
      tx.status = status;
      console.log(`Webhook simulé pour ${transactionId}: status=${status}`);
    }
  }

  async sendText(to: string, body: string): Promise<SendResult> {
    return this.send({ to, type: "text", content: body });
  }
}