import { EventEmitter } from "./events.js";
import { createLogger } from "./logger.js";
import { SQLiteDatabase } from "./db.js";
import type { Adapter, BusinessConfig, Logger, Module, ModuleContext } from "./types.js";

export class Agent {
  private modules: Module[] = [];
  private adapters: Adapter[] = [];
  private config: BusinessConfig | null = null;
  private readonly dbInstance: SQLiteDatabase;
  private readonly eventsInstance: EventEmitter;
  private readonly loggerInstance: Logger;
  private initialized = false;

  private readonly tenantId: string;

  constructor(options: { dbPath?: string; config?: BusinessConfig; logger?: Logger; tenantId?: string } = {}) {
    this.dbInstance = new SQLiteDatabase(options.dbPath ?? "merchant.db");
    this.eventsInstance = new EventEmitter();
    this.loggerInstance = options.logger ?? createLogger({ pretty: true });
    this.config = options.config ?? null;
    this.tenantId = options.tenantId ?? process.env.MERCHANT_TENANT ?? "default";
  }

  private async init(): Promise<void> {
    if (this.initialized) return;

    if (!this.config) {
      const loaded = await this.dbInstance.config.get();
      if (loaded) {
        this.config = loaded;
      }
    }

    if (!this.config) {
      throw new Error("Business configuration not found. Run 'merchant-agent init' first.");
    }

    const context: ModuleContext = {
      config: this.config,
      db: this.dbInstance,
      events: this.eventsInstance,
      logger: this.loggerInstance,
      tenantId: this.tenantId,
    };

    for (const module of this.modules) {
      await module.init(context);
      this.loggerInstance.info(`Module initialized: ${module.name}`, { version: module.version });
    }

    for (const adapter of this.adapters) {
      await adapter.init({});
      this.loggerInstance.info(`Adapter initialized: ${adapter.name}`);
    }

    this.initialized = true;
    this.loggerInstance.info("Agent initialized successfully");
  }

  async bootstrap(): Promise<void> {
    await this.init();
  }

  get db(): SQLiteDatabase {
    return this.dbInstance;
  }

  get events(): EventEmitter {
    return this.eventsInstance;
  }

  get logger(): Logger {
    return this.loggerInstance;
  }

  get businessConfig(): BusinessConfig | null {
    return this.config;
  }

  get tenantIdValue(): string {
    return this.tenantId;
  }

  use(module: Module): void {
    this.modules.push(module);
  }

  useAdapter(adapter: Adapter): void {
    this.adapters.push(adapter);
  }

  async getModule<T extends Module>(name: string): Promise<T | undefined> {
    await this.init();
    return this.modules.find((m) => m.name === name) as T | undefined;
  }

  getModuleSync<T extends Module>(name: string): T | undefined {
    return this.modules.find((m) => m.name === name) as T | undefined;
  }

  async registerPlugin(plugin: Module, adapter?: Adapter): Promise<void> {
    this.use(plugin);
    if (adapter) this.useAdapter(adapter);
  }

  async shutdown(): Promise<void> {
    for (const adapter of this.adapters) {
      if (adapter.destroy) await adapter.destroy();
    }
    for (const module of this.modules) {
      if (module.destroy) await module.destroy();
    }
    await this.dbInstance.close();
    this.initialized = false;
    this.loggerInstance.info("Agent shutdown complete");
  }
}