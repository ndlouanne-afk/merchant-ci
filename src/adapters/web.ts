import { BaseAdapter } from "./base.js";
import type { IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";
import type { IncomingMessage as _IM } from "../core/types.js";

export class WebAdapter extends BaseAdapter {
  name = "web";
  version = "1.0.0";

  private serverPort = 3001;
  private webhookSecret = "";
  private sessions = new Map<string, IncomingMessage[]>();

  async init(config: Record<string, unknown>): Promise<void> {
    await super.init(config);
    this.serverPort = Number(config.port ?? 3001);
    this.webhookSecret = String(config.webhookSecret ?? "");
  }

  async send(message: OutgoingMessage): Promise<SendResult> {
    if (!message.to.startsWith("web:")) {
      return { success: false, error: "Web adapter requires 'web:' prefixed session ID" };
    }
    const sessionId = message.to.replace("web:", "");
    const history = this.sessions.get(sessionId) ?? [];
    history.push({
      from: message.to,
      type: "text",
      content: String(message.content),
      timestamp: new Date(),
    });
    this.sessions.set(sessionId, history);
    return { success: true, messageId: `web-${Date.now()}` };
  }

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    void handler;
  }

  async getSessionHistory(sessionId: string): Promise<IncomingMessage[]> {
    return this.sessions.get(sessionId) ?? [];
  }

  get port(): number {
    return this.serverPort;
  }

  get secret(): string {
    return this.webhookSecret;
  }
}

export class WebMockAdapter extends WebAdapter {
  name = "web_mock";
  version = "1.0.0";
}