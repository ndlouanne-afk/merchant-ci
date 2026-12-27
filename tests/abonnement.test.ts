import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { EventEmitter } from "node:events";
import {
  AbonnementModule,
  computeSubscriptionStatus,
  TRIAL_DAYS,
  SUBSCRIPTION_DAYS,
  PRICE_FCFA,
  DEFAULT_MERCHANT_JID,
} from "../src/modules/abonnement";
import type { ModuleContext } from "../src/core/types";

const DAY = 24 * 60 * 60 * 1000;
const MERCHANT = DEFAULT_MERCHANT_JID;

function createHarness() {
  const store = new Map<string, Record<string, unknown>>();
  const config = {
    get: vi.fn(async (tid: string) => store.get(tid) ?? null),
    set: vi.fn(async (cfg: Record<string, unknown>, tid: string) => {
      store.set(tid, { ...(store.get(tid) ?? {}), ...cfg });
    }),
  };
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as ModuleContext["logger"];
  const sent: Array<{ to: string; message: string }> = [];
  const sender = vi.fn(async (to: string, message: string) => {
    sent.push({ to, message });
    return true;
  });
  const ctx: ModuleContext = {
    config: {} as ModuleContext["config"],
    db: { config } as unknown as ModuleContext["db"],
    events: new EventEmitter(),
    logger,
    tenantId: "test-tenant",
  };
  const module = new AbonnementModule();
  module.setWhatsAppSender(sender);
  return { store, module, sender, sent, logger, ctx };
}

function seedState(
  store: Map<string, Record<string, unknown>>,
  overrides: Record<string, unknown> = {},
  tid = "test-tenant",
) {
  const now = new Date();
  store.set(tid, {
    trialStartDate: new Date(now.getTime() - 28 * DAY).toISOString(),
    trialEndDate: new Date(now.getTime() + 2 * DAY).toISOString(),
    subscriptionStatus: "trial",
    merchantJid: MERCHANT,
    trialWelcomeSent: true,
    ...overrides,
  });
}

describe("computeSubscriptionStatus", () => {
  const now = new Date("2026-03-15T12:00:00.000Z");

  it("reports an active trial with days remaining", () => {
    const info = computeSubscriptionStatus(
      { trialStartDate: "2026-02-13T00:00:00.000Z", trialEndDate: "2026-03-18T12:00:00.000Z" },
      now,
    );
    expect(info.status).toBe("trial");
    expect(info.isTrialActive).toBe(true);
    expect(info.locked).toBe(false);
    expect(info.daysLeft).toBe(3);
  });

  it("reports an active subscription when paid and within period", () => {
    const info = computeSubscriptionStatus(
      {
        subscriptionStatus: "active",
        subscriptionStartDate: "2026-03-10T00:00:00.000Z",
        subscriptionEndDate: "2026-04-10T00:00:00.000Z",
      },
      now,
    );
    expect(info.status).toBe("active");
    expect(info.isSubscribed).toBe(true);
    expect(info.locked).toBe(false);
    expect(info.daysLeft).toBe(26);
  });

  it("locks the bot in read-only mode after the trial ends without payment", () => {
    const info = computeSubscriptionStatus(
      { trialStartDate: "2026-01-01T00:00:00.000Z", trialEndDate: "2026-01-31T00:00:00.000Z" },
      now,
    );
    expect(info.status).toBe("expired");
    expect(info.locked).toBe(true);
    expect(info.isSubscribed).toBe(false);
    expect(info.daysLeft).toBe(0);
  });

  it("ignores a stale active subscription whose end date has passed", () => {
    const info = computeSubscriptionStatus(
      {
        subscriptionStatus: "active",
        subscriptionStartDate: "2025-12-01T00:00:00.000Z",
        subscriptionEndDate: "2025-12-31T00:00:00.000Z",
        trialStartDate: "2025-12-01T00:00:00.000Z",
        trialEndDate: "2025-12-31T00:00:00.000Z",
      },
      now,
    );
    expect(info.status).toBe("expired");
    expect(info.locked).toBe(true);
  });

  it("computes 30 days for trial and subscription windows", () => {
    expect(TRIAL_DAYS).toBe(30);
    expect(SUBSCRIPTION_DAYS).toBe(30);
    expect(PRICE_FCFA).toBe(1500);
  });
});

describe("AbonnementModule", () => {
  let harness: ReturnType<typeof createHarness>;

  beforeEach(() => {
    harness = createHarness();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("onFirstMessage", () => {
    it("starts a 30-day trial and sends the welcome message once", async () => {
      await harness.module.init(harness.ctx);
      const { status, trialJustStarted } = await harness.module.onFirstMessage("test-tenant", MERCHANT);

      expect(trialJustStarted).toBe(true);
      expect(status.status).toBe("trial");
      expect(status.locked).toBe(false);
      expect(status.daysLeft).toBe(30);
      expect(harness.sent.length).toBe(1);
      expect(harness.sent[0].to).toBe(MERCHANT);
      expect(harness.sent[0].message).toContain("essai gratuit de 30 jours");
      expect(harness.sent[0].message).toContain(`${PRICE_FCFA} FCFA`);
      harness.module.destroy();
    });

    it("does not resend the welcome on subsequent messages", async () => {
      await harness.module.init(harness.ctx);
      await harness.module.onFirstMessage("test-tenant", MERCHANT);
      const before = harness.sent.length;
      const { status, trialJustStarted } = await harness.module.onFirstMessage("test-tenant", MERCHANT);

      expect(trialJustStarted).toBe(false);
      expect(harness.sent.length).toBe(before);
      expect(status.status).toBe("trial");
      harness.module.destroy();
    });

    it("does not block an already-active tenant", async () => {
      seedState(harness.store, {
        subscriptionStatus: "active",
        subscriptionStartDate: new Date().toISOString(),
        subscriptionEndDate: new Date(Date.now() + 10 * DAY).toISOString(),
        trialStartDate: new Date().toISOString(),
        trialEndDate: new Date(Date.now() + 10 * DAY).toISOString(),
      });
      await harness.module.init(harness.ctx);
      const { status } = await harness.module.onFirstMessage("test-tenant", MERCHANT);
      expect(status.status).toBe("active");
      expect(harness.sent.length).toBe(0);
      harness.module.destroy();
    });
  });

  describe("checkAndNotify", () => {
    it("sends the J-3 reminder once and includes payment instructions", async () => {
      await harness.module.init(harness.ctx);
      seedState(harness.store, { reminderJ3Sent: false, reminderJ1Sent: false });

      const first = await harness.module.checkAndNotify("test-tenant");
      expect(first.sent).toEqual(["j3"]);
      expect(harness.sent.length).toBe(1);
      expect(harness.sent[0].to).toBe(MERCHANT);
      expect(harness.sent[0].message).toContain("3 jours restants");
      expect(harness.sent[0].message).toContain(`${PRICE_FCFA} FCFA`);
      expect(harness.sent[0].message).toContain("ABONNEMENT");

      const second = await harness.module.checkAndNotify("test-tenant");
      expect(second.sent).toEqual([]);
      expect(harness.sent.length).toBe(1);
      harness.module.destroy();
    });

    it("sends the J-1 reminder when J-3 was already sent and the trial ends tomorrow", async () => {
      await harness.module.init(harness.ctx);
      seedState(harness.store, {
        trialEndDate: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
        reminderJ3Sent: true,
        reminderJ1Sent: false,
      });

      const result = await harness.module.checkAndNotify("test-tenant");
      expect(result.sent).toEqual(["j1"]);
      expect(harness.sent[0].message).toContain("demain le dernier jour");
      expect(harness.sent[0].message).toContain("lecture seule");
      harness.module.destroy();
    });

    it("sends the expired notice only once and keeps the read-only lock", async () => {
      await harness.module.init(harness.ctx);
      seedState(harness.store, {
        trialStartDate: new Date(Date.now() - 31 * DAY).toISOString(),
        trialEndDate: new Date(Date.now() - 1 * DAY).toISOString(),
        expiredNoticeSent: false,
      });

      const first = await harness.module.checkAndNotify("test-tenant");
      expect(first.sent).toEqual(["expired"]);
      expect(harness.sent[0].message).toContain("lecture seule");
      expect(harness.sent[0].message).toContain(`${PRICE_FCFA} FCFA`);

      const status = await harness.module.getStatus("test-tenant");
      expect(status.locked).toBe(true);

      const second = await harness.module.checkAndNotify("test-tenant");
      expect(second.sent).toEqual([]);
      expect(harness.sent.length).toBe(1);
      harness.module.destroy();
    });

    it("does not notify before the trial starts", async () => {
      await harness.module.init(harness.ctx);
      const result = await harness.module.checkAndNotify("test-tenant");
      expect(result.sent).toEqual([]);
      expect(harness.sent.length).toBe(0);
      harness.module.destroy();
    });
  });

  describe("confirmSubscription", () => {
    it("activates the subscription for 30 days after payment confirmation", async () => {
      seedState(harness.store, {
        trialStartDate: new Date(Date.now() - 31 * DAY).toISOString(),
        trialEndDate: new Date(Date.now() - 1 * DAY).toISOString(),
      });
      await harness.module.init(harness.ctx);

      const { status } = await harness.module.confirmSubscription("test-tenant");
      expect(status.status).toBe("active");
      expect(status.locked).toBe(false);
      expect(status.isSubscribed).toBe(true);
      expect(status.daysLeft).toBe(30);
      harness.module.destroy();
    });
  });

  describe("testimonials", () => {
    it("rejects short testimonials and accepts longer ones", async () => {
      await harness.module.init(harness.ctx);
      expect(await harness.module.addTestimonial("test-tenant", MERCHANT, "Très bien")).toBe(false);
      expect(await harness.module.addTestimonial("test-tenant", MERCHANT, "Le bot répond vite et les commandes partent tout seuls, super!")).toBe(true);
      const list = await harness.module.getTestimonials("test-tenant");
      expect(list.length).toBe(1);
      expect(list[0].text).toContain("Le bot répond vite");
      harness.module.destroy();
    });

    it("captures a testimonial within the 30-minute window after a request", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-01T10:00:00.000Z"));
      await harness.module.init(harness.ctx);
      await harness.module.requestTestimonial("test-tenant", MERCHANT);
      expect(await harness.module.consumeTestimonial("test-tenant", MERCHANT, "Témoin: l'agent a boosté mes ventes en deux semaines.")).toBe(true);
      expect(await harness.module.consumeTestimonial("test-tenant", MERCHANT, "Témoin: l'agent a boosté mes ventes en deux semaines.")).toBe(false);
      harness.module.destroy();
    });

    it("expires the testimonial request after 30 minutes", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-01T10:00:00.000Z"));
      await harness.module.init(harness.ctx);
      await harness.module.requestTestimonial("test-tenant", MERCHANT);
      vi.setSystemTime(new Date("2026-05-01T10:31:00.000Z"));
      expect(await harness.module.consumeTestimonial("test-tenant", MERCHANT, "Témoin: l'agent a boosté mes ventes en deux semaines.")).toBe(false);
      harness.module.destroy();
    });

    it("keeps testimonials stored per merchant and reuses them", async () => {
      await harness.module.init(harness.ctx);
      await harness.module.addTestimonial("test-tenant", MERCHANT, "Premier témoignage bien écrit ici");
      await harness.module.addTestimonial("test-tenant", MERCHANT, "Deuxième témoignage également bien écrit");
      const list = await harness.module.getTestimonials("test-tenant");
      expect(list.length).toBe(2);
      harness.module.destroy();
    });
  });
});