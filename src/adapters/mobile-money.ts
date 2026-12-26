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
}

export class MobileMoneyAdapter extends BaseAdapter {
  name = "mobile_money";
  version = "1.0.0";

  private mmConfig: MobileMoneyConfig = { provider: "mtn" };

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.mmConfig = {
      provider: (config.provider as MobileMoneyProvider) ?? "mtn",
      apiKey: config.apiKey as string,
      apiSecret: config.apiSecret as string,
      merchantId: config.merchantId as string,
      merchantPhone: config.merchantPhone as string,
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

    // En production, appeler les APIs réelles des opérateurs
    // MTN: https://momodeveloper.mtn.com
    // Orange: https://developer.orange.com
    // Wave: https://developer.wave.com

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
   * Vérifier le statut d'un paiement
   */
  async checkPaymentStatus(transactionId: string): Promise<{ transactionId: string; status: "pending" | "completed" | "failed"; amount?: number }> {
    // En production, interroger l'API de l'opérateur
    return {
      transactionId,
      status: "completed",
    };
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

export class MobileMoneyMockAdapter extends BaseAdapter {
  name = "mobile_money_mock";
  version = "1.0.0";

  private transactions: Map<string, { amount: number; status: string; phone: string }> = new Map();

  async init(_config: Record<string, unknown>): Promise<void> {
    await super.init(_config);
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    return { success: true, messageId: `mock-mm-${Date.now()}` };
  }

  async requestPayment(params: { amount: number; customerPhone: string; reference: string }): Promise<{ transactionId: string; status: string; provider: string }> {
    const transactionId = `MM-MOCK-${Date.now()}`;
    this.transactions.set(transactionId, { amount: params.amount, status: "completed", phone: params.customerPhone });
    return { transactionId, status: "completed", provider: "mtn" };
  }

  async checkPaymentStatus(transactionId: string): Promise<{ transactionId: string; status: "pending" | "completed" | "failed"; amount?: number }> {
    const tx = this.transactions.get(transactionId);
    return { transactionId, status: (tx?.status as "completed") ?? "pending", amount: tx?.amount };
  }
}
