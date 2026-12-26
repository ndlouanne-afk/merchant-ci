import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";
import axios from "axios";

export class TelegramAdapter extends BaseAdapter {
  name = "telegram";
  version = "1.0.0";

  private apiUrl = "https://api.telegram.org";
  private botToken = "";
  private chatId = "";

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.botToken = String(config.botToken ?? "");
    this.chatId = String(config.chatId ?? "");
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    if (!this.botToken) {
      return { success: false, error: "Telegram adapter not configured (botToken)" };
    }
    const target = message.to.startsWith("telegram:") ? message.to.replace("telegram:", "") : (message.to || this.chatId);
    if (!target) {
      return { success: false, error: "No chat id provided" };
    }
    try {
      const response = await axios.post(
        `${this.apiUrl}/bot${this.botToken}/sendMessage`,
        {
          chat_id: target,
          text: String(message.content),
          parse_mode: "Markdown",
        }
      );
      return { success: true, messageId: String(response.data.result?.message_id ?? "") };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown Telegram error",
      };
    }
  }

  private polling = false;
  private offset = 0;

  async startPolling(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    if (!this.botToken) throw new Error("Telegram adapter not configured (botToken)");
    this.polling = true;
    const loop = async () => {
      while (this.polling) {
        try {
          const res = await axios.get(`${this.apiUrl}/bot${this.botToken}/getUpdates`, {
            params: { offset: this.offset, timeout: 30 },
          });
          const updates = res.data?.result ?? [];
          for (const u of updates) {
            this.offset = u.update_id + 1;
            const m = u.message;
            if (m?.text) {
              await handler({
                from: String(m.chat?.id),
                type: "text",
                content: m.text,
                timestamp: new Date(m.date * 1000),
                metadata: { chatId: m.chat?.id, username: m.from?.username },
              });
            }
          }
        } catch (err) {
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
    };
    loop().catch(() => {});
  }

  stopPolling(): void {
    this.polling = false;
  }

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    await this.startPolling(handler);
  }
}

export class TelegramMockAdapter extends BaseAdapter {
  name = "telegram_mock";
  version = "1.0.0";

  private messages: OutgoingMessage[] = [];

  async init(_config: Record<string, unknown>): Promise<void> {
    await super.init(_config);
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    this.messages.push(message);
    return { success: true, messageId: `telegrammock-${Date.now()}` };
  }

  getSentMessages(): OutgoingMessage[] {
    return [...this.messages];
  }

  async sendText(to: string, body: string): Promise<SendResult> {
    return this.send({ to, type: "text", content: body });
  }
}
