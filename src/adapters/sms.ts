import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";

export class SMSAdapter extends BaseAdapter {
  name = "sms";
  version = "1.0.0";

  private providerUrl = "";
  private apiKey = "";
  private sender = "";

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.providerUrl = String(config.providerUrl ?? "");
    this.apiKey = String(config.apiKey ?? "");
    this.sender = String(config.sender ?? "");
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    if (!this.providerUrl || !this.apiKey) {
      return { success: false, error: "SMS adapter not configured (providerUrl / apiKey)" };
    }
    try {
      const response = await fetch(this.providerUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          to: message.to,
          from: this.sender,
          text: message.content as string,
        }),
      });
      if (!response.ok) {
        return { success: false, error: `SMS provider error: ${response.status}` };
      }
      return { success: true, messageId: `sms-${Date.now()}` };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown SMS error",
      };
    }
  }

  async receive(_handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    throw new Error("SMS reception not implemented in base adapter");
  }
}

export class SMSMockAdapter extends BaseAdapter {
  name = "sms_mock";
  version = "1.0.0";

  private messages: OutgoingMessage[] = [];

  async send(message: OutgoingMessage): Promise<SendResult> {
    this.messages.push(message);
    return { success: true, messageId: `smsmock-${Date.now()}` };
  }

  getSentMessages(): OutgoingMessage[] {
    return [...this.messages];
  }
}