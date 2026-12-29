import type { Module, ModuleContext } from "../core/types.js";

export type SubscriptionStatus = "trial" | "active" | "expired";

export interface SubscriptionState {
  trialStartDate?: string;
  trialEndDate?: string;
  subscriptionStartDate?: string;
  subscriptionEndDate?: string;
  subscriptionStatus?: SubscriptionStatus;
  merchantJid?: string;
  trialWelcomeSent?: boolean;
  reminderJ3Sent?: boolean;
  reminderJ1Sent?: boolean;
  expiredNoticeSent?: boolean;
  testimonials?: Array<{ merchantJid: string; text: string; createdAt: string }>;
}

export interface SubscriptionStatusInfo {
  status: SubscriptionStatus;
  isTrialActive: boolean;
  isSubscribed: boolean;
  locked: boolean;
  daysLeft: number;
  trialEndDate: string | null;
  subscriptionEndDate: string | null;
}

export const TRIAL_DAYS = 30;
export const SUBSCRIPTION_DAYS = 30;
export const PRICE_FCFA = 1500;
export const DEFAULT_MERCHANT_JID = "+225 07 00 75 96 87";
const DEFAULT_TENANT_ID = "default";
const DAY_MS = 24 * 60 * 60 * 1000;
const STATE_KEYS = [
  "trialStartDate",
  "trialEndDate",
  "subscriptionStartDate",
  "subscriptionEndDate",
  "subscriptionStatus",
  "merchantJid",
  "trialWelcomeSent",
  "reminderJ3Sent",
  "reminderJ1Sent",
  "expiredNoticeSent",
  "testimonials",
] as const;

const MERCHANT_PHONE = DEFAULT_MERCHANT_JID;

function paymentInstructions(): string {
  return [
    `*Pour vous abonner (${PRICE_FCFA} FCFA / mois) :*`,
    `MTN : *150*1*1*${PRICE_FCFA}*${MERCHANT_PHONE}#`,
    `Orange : #144*${PRICE_FCFA}*${MERCHANT_PHONE}#`,
    `Wave : ouvrez l'app Wave → Payer → ${MERCHANT_PHONE}`,
    `Moov : *155*${PRICE_FCFA}*${MERCHANT_PHONE}#`,
    `\nEnvoyez *ABONNEMENT* après le transfert : votre bot est activé immédiatement.`,
  ].join("\n");
}

export function computeSubscriptionStatus(state: SubscriptionState, now: Date = new Date()): SubscriptionStatusInfo {
  const trialEnd = state.trialEndDate
    ? new Date(state.trialEndDate)
    : state.trialStartDate
      ? new Date(new Date(state.trialStartDate).getTime() + TRIAL_DAYS * DAY_MS)
      : null;
  const subEnd = state.subscriptionEndDate
    ? new Date(state.subscriptionEndDate)
    : state.subscriptionStartDate
      ? new Date(new Date(state.subscriptionStartDate).getTime() + SUBSCRIPTION_DAYS * DAY_MS)
      : null;
  const subscribed = state.subscriptionStatus === "active" && subEnd !== null && subEnd.getTime() > now.getTime();
  if (subscribed && subEnd) {
    return {
      status: "active",
      isTrialActive: false,
      isSubscribed: true,
      locked: false,
      daysLeft: Math.max(0, Math.ceil((subEnd.getTime() - now.getTime()) / DAY_MS)),
      trialEndDate: trialEnd ? trialEnd.toISOString() : null,
      subscriptionEndDate: subEnd.toISOString(),
    };
  }
  if (trialEnd && trialEnd.getTime() > now.getTime()) {
    return {
      status: "trial",
      isTrialActive: true,
      isSubscribed: false,
      locked: false,
      daysLeft: Math.max(0, Math.ceil((trialEnd.getTime() - now.getTime()) / DAY_MS)),
      trialEndDate: trialEnd.toISOString(),
      subscriptionEndDate: null,
    };
  }
  return {
    status: "expired",
    isTrialActive: false,
    isSubscribed: false,
    locked: true,
    daysLeft: 0,
    trialEndDate: trialEnd ? trialEnd.toISOString() : null,
    subscriptionEndDate: subEnd ? subEnd.toISOString() : null,
  };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-CI", { day: "numeric", month: "long", year: "numeric" });
}

const TRIAL_WELCOME = (end: string) =>
  `🎉 *Votre essai gratuit de 30 jours commence aujourd'hui !*\n\n` +
  `Vous avez jusqu'au *${formatDate(end)}* pour utiliser votre assistant commercial : catalogue, stocks, commandes et suivi clients, sans aucun frais.\n\n` +
  `À la fin de l'essai, l'abonnement est de *${PRICE_FCFA} FCFA / mois*. Vous recevrez des rappels à J-3 et J-1.\n\n` +
  `Tapez *aide* pour voir les options.`;

const REMINDER_J3 = (end: string) =>
  `⏰ *Rappel essai — 3 jours restants*\n\n` +
  `Votre essai gratuit merchant.ci se termine le *${formatDate(end)}*. Après cette date, les commandes et les paiements seront suspendus si vous n'abonnez pas.\n\n` +
  `Abonnement : *${PRICE_FCFA} FCFA / mois*\n\n` +
  `${paymentInstructions()}`;

const REMINDER_J1 = (end: string) =>
  `⏰ *Rappel essai — demain le dernier jour*\n\n` +
  `Votre essai gratuit merchant.ci se termine demain (*${formatDate(end)}*). Sans abonnement, votre bot passera en lecture seule à partir de cette date.\n\n` +
  `Abonnement : *${PRICE_FCFA} FCFA / mois*\n\n` +
  `${paymentInstructions()}`;

const EXPIRED_NOTICE = () =>
  `⚠️ *Votre essai gratuit est terminé*\n\n` +
  `Votre bot reste en lecture seule : vous pouvez toujours consulter votre catalogue et votre stock, mais les commandes et les paiements sont suspendus.\n\n` +
  `Pour tout réactiver — *${PRICE_FCFA} FCFA / mois* :\n\n` +
  `${paymentInstructions()}`;

export class AbonnementModule implements Module {
  name = "abonnement";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private tenantId = DEFAULT_TENANT_ID;
  private sender: ((to: string, message: string) => Promise<boolean>) | null = null;
  private timer: NodeJS.Timeout | null = null;
  private readonly awaitingTestimonial = new Map<string, { tenantId: string; at: number }>();

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
    this.tenantId = context.tenantId ?? process.env.MERCHANT_TENANT ?? DEFAULT_TENANT_ID;
    this.timer = setInterval(() => {
      void this.checkAndNotify().catch((err) => this.ctx.logger.error(`Erreur vérification abonnement: ${err instanceof Error ? err.message : err}`));
    }, 60 * 60 * 1000);
  }

  async destroy(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  setWhatsAppSender(sender: (to: string, message: string) => Promise<boolean>): void {
    this.sender = sender;
  }

  private async load(tenantId: string): Promise<SubscriptionState> {
    const config = await this.ctx.db.config.get(tenantId);
    if (!config) return {};
    const raw = config as unknown as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of STATE_KEYS) if (raw[key] !== undefined) out[key] = raw[key];
    return out as SubscriptionState;
  }

  private async save(tenantId: string, state: SubscriptionState): Promise<void> {
    const clean: Record<string, unknown> = {};
    for (const key of STATE_KEYS) if (state[key] !== undefined) clean[key] = state[key];
    await this.ctx.db.config.set(clean as any, tenantId);
  }

  async getStatus(tenantId?: string): Promise<SubscriptionStatusInfo & { merchantJid?: string }> {
    const state = await this.load(tenantId ?? this.tenantId);
    return {
      ...computeSubscriptionStatus(state),
      merchantJid: state.merchantJid,
    };
  }

  /** Crée l'essai au premier message du commerçant et l'enregistre comme numéro destinataire. */
  async onFirstMessage(tenantId?: string, merchantJid?: string): Promise<{ status: SubscriptionStatusInfo; trialJustStarted: boolean }> {
    const tid = tenantId ?? this.tenantId;
    const state = await this.load(tid);
    const trialJustStarted = !state.trialStartDate;
    const next: SubscriptionState = { ...state };
    if (merchantJid) next.merchantJid = merchantJid;
    if (trialJustStarted) {
      const now = new Date();
      next.trialStartDate = now.toISOString();
      next.trialEndDate = new Date(now.getTime() + TRIAL_DAYS * DAY_MS).toISOString();
      next.subscriptionStatus = "trial";
      next.trialWelcomeSent = false;
    }
    if (trialJustStarted && !next.trialWelcomeSent) {
      next.trialWelcomeSent = true;
      await this.save(tid, next);
      const status = computeSubscriptionStatus(next);
      if (this.sender && status.trialEndDate) {
        try {
          await this.sender(next.merchantJid ?? MERCHANT_PHONE, TRIAL_WELCOME(status.trialEndDate));
        } catch (err) {
          this.ctx.logger.warn(`Échec envoi message d'essai: ${err instanceof Error ? err.message : err}`);
        }
      }
      return { status: computeSubscriptionStatus(next), trialJustStarted: true };
    }
    return { status: computeSubscriptionStatus(next), trialJustStarted: false };
  }

  /** Confirme l'abonnement après le paiement Mobile Money (le commerçant envoie "ABONNEMENT"). */
  async confirmSubscription(tenantId?: string): Promise<{ status: SubscriptionStatusInfo; state: SubscriptionState }> {
    const tid = tenantId ?? this.tenantId;
    const state = await this.load(tid);
    const now = new Date();
    const next: SubscriptionState = {
      ...state,
      subscriptionStartDate: now.toISOString(),
      subscriptionEndDate: new Date(now.getTime() + SUBSCRIPTION_DAYS * DAY_MS).toISOString(),
      subscriptionStatus: "active",
      reminderJ3Sent: true,
      reminderJ1Sent: true,
      expiredNoticeSent: true,
    };
    await this.save(tid, next);
    return { state: next, status: computeSubscriptionStatus(next) };
  }

  /** Enregistre un témoignage recueilli pendant l'essai (pour l'affiche publicitaire). */
  async addTestimonial(tenantId: string, merchantJid: string, text: string): Promise<boolean> {
    const clean = text.trim();
    if (clean.length < 10) return false;
    const state = await this.load(tenantId);
    const testimonials = Array.isArray(state.testimonials) ? state.testimonials : [];
    testimonials.push({ merchantJid, text: clean, createdAt: new Date().toISOString() });
    const next = { ...state, testimonials: testimonials.slice(-50) };
    await this.save(tenantId, next);
    this.ctx.logger.info(`Témoignage enregistré (${testimonials.length})`);
    return true;
  }

  async requestTestimonial(tenantId: string, merchantJid: string): Promise<void> {
    this.awaitingTestimonial.set(merchantJid, { tenantId, at: Date.now() });
  }

  async consumeTestimonial(tenantId: string, merchantJid: string, text: string): Promise<boolean> {
    const pending = this.awaitingTestimonial.get(merchantJid);
    if (!pending || pending.tenantId !== tenantId || Date.now() - pending.at > 30 * 60 * 1000) return false;
    this.awaitingTestimonial.delete(merchantJid);
    return this.addTestimonial(tenantId, merchantJid, text);
  }

  async getTestimonials(tenantId?: string): Promise<Array<{ merchantJid: string; text: string; createdAt: string }>> {
    const state = await this.load(tenantId ?? this.tenantId);
    return Array.isArray(state.testimonials) ? state.testimonials : [];
  }

  /** Envoie les rappels J-3 / J-1 et l'avis de restriction, une seule fois par étape. */
  async checkAndNotify(tenantId?: string): Promise<{ status: SubscriptionStatusInfo; sent: string[] }> {
    const tid = tenantId ?? this.tenantId;
    const state = await this.load(tid);
    if (!state.trialStartDate && state.subscriptionStatus !== "active") {
      return { status: computeSubscriptionStatus(state), sent: [] };
    }
    const status = computeSubscriptionStatus(state);
    const sent: string[] = [];
    const jid = state.merchantJid ?? MERCHANT_PHONE;
    if (status.status === "trial" && status.trialEndDate) {
      if (status.daysLeft <= 3 && !state.reminderJ3Sent) {
        sent.push("j3");
      } else if (status.daysLeft <= 1 && !state.reminderJ1Sent) {
        sent.push("j1");
      }
    } else if (status.status === "expired" && !state.expiredNoticeSent) {
      sent.push("expired");
    }
    if (sent.length === 0) return { status, sent };
    const message =
      sent.includes("j3")
        ? REMINDER_J3(status.trialEndDate ?? state.trialEndDate ?? new Date().toISOString())
        : sent.includes("j1")
          ? REMINDER_J1(status.trialEndDate ?? state.trialEndDate ?? new Date().toISOString())
          : EXPIRED_NOTICE();
    const ok = await this.sendWhatsApp(jid, message);
    if (ok) {
      const next: SubscriptionState = { ...state };
      if (sent.includes("j3")) next.reminderJ3Sent = true;
      if (sent.includes("j1")) next.reminderJ1Sent = true;
      if (sent.includes("expired")) next.expiredNoticeSent = true;
      await this.save(tid, next);
    }
    return { status, sent };
  }

  private async sendWhatsApp(to: string, message: string): Promise<boolean> {
    if (!this.sender) {
      this.ctx.logger.warn("Abonnement: expéditeur WhatsApp non configuré, rappel mis de côté");
      return false;
    }
    try {
      return await this.sender(to, message);
    } catch (err) {
      this.ctx.logger.error(`Erreur envoi rappel abonnement: ${err instanceof Error ? err.message : err}`);
      return false;
    }
  }
}