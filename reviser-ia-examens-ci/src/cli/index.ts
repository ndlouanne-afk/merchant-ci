#!/usr/bin/env node
import { Agent } from "../core/agent.js";
import { QCMModule } from "../modules/qcm.js";
import { AnnalesModule } from "../modules/annales.js";
import { RevisionModule } from "../modules/revision.js";
import { FlashcardsModule } from "../modules/flashcards.js";
import { SimulationModule } from "../modules/simulation.js";

const agent = new Agent();
agent.use(new QCMModule());
agent.use(new AnnalesModule());
agent.use(new RevisionModule());
agent.use(new FlashcardsModule());
agent.use(new SimulationModule());

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (!command) {
    console.log("Ropero — agent de préparation aux examens CI\n");
    console.log("Usage: node dist/cli/index.js <commande> [options]");
    console.log("\nCommandes disponibles :");
    console.log("  qcm --level CEPE --subject mathematiques [--count 5]");
    console.log("  annales --level CEPE --subject mathematiques");
    console.log("  revision --level BAC --examDate 2026-07-15");
    console.log("  flashcards --level CEPE --subject mathematiques");
    console.log("  simulation --level BAC --subject mathematiques --minutes 30");
    process.exit(0);
  }
  const parse = (args: string[], keys: string[]): Record<string, string> => {
    const out: Record<string, string> = {};
    for (let i = 0; i < args.length; i++) {
      if (args[i].startsWith("--")) {
        const key = args[i].slice(2);
        out[key] = args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : "true";
      }
    }
    return out;
  };
  const options = parse(args, []);
  const result = await agent.run(command, options);
  console.log(result);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
