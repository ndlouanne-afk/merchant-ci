import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";
import axios from "axios";

export class WhatsAppAdapter extends BaseAdapter {
  name = "whatsapp";
  version = "1.0.0";

  private apiUrl = "https://graph.facebook.com/v19.0";
  private businessAccountId = "";
  private accessToken = "";

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.businessAccountId = String(config.businessAccountId ?? "");
    this.accessToken = String(config.accessToken ?? "");
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    if (!this.businessAccountId || !this.accessToken) {
      return { success: false, error: "WhatsApp adapter not configured (businessAccountId / accessToken)" };
    }
    try {
      const response = await axios.post(
        `${this.apiUrl}/${this.businessAccountId}/messages`,
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: message.to,
          type: message.type,
          text: message.type === "text" ? { body: message.content as string } : undefined,
        },
        { headers: { Authorization: `Bearer ${this.accessToken}` } }
      );
      return { success: true, messageId: response.data.messages?.[0]?.id };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown WhatsApp error",
      };
    }
  }

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    if (typeof (this as unknown as { webhookHandler?: unknown }).webhookHandler !== "function") {
      return;
    }
    throw new Error("Webhook reception must be handled by the API layer");
  }
}

export class WhatsAppMockAdapter extends BaseAdapter {
  name = "whatsapp_mock";
  version = "1.0.0";

  private messages: OutgoingMessage[] = [];

  async init(_config: Record<string, unknown>): Promise<void> {
    await super.init(_config);
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    this.messages.push(message);
    return { success: true, messageId: `mock-${Date.now()}` };
  }

  getSentMessages(): OutgoingMessage[] {
    return [...this.messages];
  }

  async sendText(to: string, body: string): Promise<SendResult> {
    return this.send({ to, type: "text", content: body });
  }
}