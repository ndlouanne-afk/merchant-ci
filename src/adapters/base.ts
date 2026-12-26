import type { Adapter, IncomingMessage, OutgoingMessage, SendResult } from "../core/types.js";

export abstract class BaseAdapter implements Adapter {
  abstract name: string;
  abstract version: string;
  protected config: Record<string, unknown> = {};

  async init(config: Record<string, unknown>): Promise<void> {
    this.config = config;
  }

  abstract send(message: OutgoingMessage): Promise<SendResult>;

  async receive(handler: (message: IncomingMessage) => Promise<void>): Promise<void> {
    void handler;
  }

  async destroy(): Promise<void> {}
}

export const AdapterRegistry = {
  adapters: new Map<string, Adapter>(),
  register(adapter: Adapter): void {
    this.adapters.set(adapter.name, adapter);
  },
  get(name: string): Adapter | undefined {
    return this.adapters.get(name);
  },
};