import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";
import fs from "fs";
import path from "path";

// Local WhatsApp via whatsapp-web.js (QR code, no Business API needed)
export class WhatsAppWebAdapter extends BaseAdapter {
  name = "whatsapp_web";
  version = "1.0.0";

  private client: any = null;
  private ready = false;
  private sessionPath: string = "";

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.sessionPath = String(config.sessionPath ?? path.join(process.cwd(), `.wwebjs_auth-${String(config.clientId ?? "merchant")}`));

    try {
      const wwj = await import("whatsapp-web.js");
      const Client = (wwj as any).default?.Client ?? (wwj as any).Client;
      const LocalAuth = (wwj as any).default?.LocalAuth ?? (wwj as any).LocalAuth;

      // Try to restore existing session from disk
      let authStrategy: any;
      if (fs.existsSync(this.sessionPath)) {
        try {
          const existingSession = JSON.parse(fs.readFileSync(this.sessionPath, "utf-8"));
          authStrategy = new LocalAuth({ clientId: String(config.clientId ?? "merchant") });
          // Restore session state
          Object.keys(existingSession).forEach((key: string) => {
            ;(authStrategy as any)[key] = existingSession[key];
          });
          console.log("🔄 Session WhatsApp restaurée depuis le disque (pas de QR requis)");
        } catch (restoreErr) {
          console.warn("⚠️ Impossible de restaurer la session WhatsApp, nouvelle connexion requise:", restoreErr instanceof Error ? restoreErr.message : restoreErr);
          authStrategy = new LocalAuth({ clientId: String(config.clientId ?? "merchant") });
        }
      } else {
        authStrategy = new LocalAuth({ clientId: String(config.clientId ?? "merchant") });
      }

      this.client = new Client({
        authStrategy,
        puppeteer: { headless: true, args: ["--no-sandbox"] },
      });

      // Persist session state on ready/write to disk
      this.client.on("ready", () => {
        this.ready = true;
        // Save session to disk for future restarts without QR
        try {
          const sessionData = (this.client as any).authStrategy?.creds || {};
          fs.writeFileSync(this.sessionPath, JSON.stringify(sessionData, null, 2));
          console.log("💾 Session WhatsApp sauvegardée sur disque pour reconnexion future");
        } catch (saveErr) {
          console.warn("⚠️ Impossible de sauvegarder la session WhatsApp:", saveErr instanceof Error ? saveErr.message : saveErr);
        }
        console.log("✅ WhatsApp Web connecté !");
      });

      this.client.on("qr", (qr: string) => {
        console.log("\n📱 Scannez ce QR code avec WhatsApp pour connecter le bot :\n");
        console.log(qr);
        console.log("\n");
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
    // Optionally clean up session file on destroy
    try {
      if (fs.existsSync(this.sessionPath)) {
        fs.unlinkSync(this.sessionPath);
        console.log("🧹 Session WhatsApp nettoyée sur destruction");
      }
    } catch {}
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