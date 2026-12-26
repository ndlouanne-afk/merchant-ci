import type { Module, ModuleContext, Plugin } from "./types.js";

export class PluginManager {
  private plugins: Module[] = [];

  constructor(private readonly context: ModuleContext) {}

  async load(plugin: Module): Promise<void> {
    const meta = plugin as Module & { plugin?: Plugin };
    const name = meta.plugin?.name ?? meta.name;
    if (this.plugins.some((p) => p.name === name)) {
      throw new Error(`Plugin ${name} already loaded`);
    }
    await this.plugins.push(plugin);
    await plugin.init(this.context);
  }

  async unload(name: string): Promise<void> {
    const index = this.plugins.findIndex((p) => p.name === name);
    if (index === -1) throw new Error(`Plugin ${name} not loaded`);
    const plugin = this.plugins[index];
    if (plugin.destroy) await plugin.destroy();
    this.plugins.splice(index, 1);
  }

  getLoaded(): Module[] {
    return [...this.plugins];
  }
}

export function definePlugin(meta: Plugin, impl: Module): Module {
  return { ...meta, ...impl } as unknown as Module;
}