import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";

// Local WhatsApp via whatsapp-web.js (QR code, no Business API needed)
export class WhatsAppWebAdapter extends BaseAdapter {
  name = "whatsapp_web";
  version = "1.0.0";

  private client: any = null;
  private ready = false;

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    try {
      const wwj = await import("whatsapp-web.js");
      const Client = (wwj as any).default?.Client ?? (wwj as any).Client;
      const LocalAuth = (wwj as any).default?.LocalAuth ?? (wwj as any).LocalAuth;
      this.client = new Client({
        authStrategy: new LocalAuth({ clientId: String(config.clientId ?? "merchant") }),
        puppeteer: { headless: true, args: ["--no-sandbox"] },
      });

      this.client.on("qr", (qr: string) => {
        console.log("\n📱 Scannez ce QR code avec WhatsApp pour connecter le bot :\n");
        console.log(qr);
        console.log("\n");
      });

      this.client.on("ready", () => {
        this.ready = true;
        console.log("✅ WhatsApp Web connecté !");
      });

      this.client.on("message", async (msg: any) => {
        const handler = (this as any).__messageHandler;
        if (handler) {
          await handler({
            from: msg.from,
            type: "text",
            content: msg.body,
            timestamp: new Date(),
            metadata: { chatId: msg.from, isGroup: msg.from.includes("@g") },
          });
        }
      });

      await this.client.initialize();
    } catch (err) {
      console.warn("⚠️ WhatsApp Web non disponible (installez puppeteer):", err instanceof Error ? err.message : err);
    }
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    if (!this.client || !this.ready) {
      return { success: false, error: "WhatsApp Web not ready" };
    }
    try {
      const chatId = message.to.includes("@") ? message.to : `${message.to}@c.us`;
      await this.client.sendMessage(chatId, String(message.content));
      return { success: true, messageId: `wa-${Date.now()}` };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
    }
  }

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    (this as any).__messageHandler = handler;
  }

  async destroy(): Promise<void> {
    if (this.client) {
      await this.client.destroy();
    }
  }
}

export class WhatsAppWebMockAdapter extends BaseAdapter {
  name = "whatsapp_web_mock";
  version = "1.0.0";

  private messages: OutgoingMessage[] = [];

  async init(_config: Record<string, unknown>): Promise<void> {
    await super.init(_config);
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    this.messages.push(message);
    return { success: true, messageId: `wamock-${Date.now()}` };
  }

  getSentMessages(): OutgoingMessage[] {
    return [...this.messages];
  }

  async sendText(to: string, body: string): Promise<SendResult> {
    return this.send({ to, type: "text", content: body });
  }
}