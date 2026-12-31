import { describe, it, expect } from "vitest";
import { AnnalesModule } from "../src/modules/annales.js";
import { RevisionModule } from "../src/modules/revision.js";
import { FlashcardsModule } from "../src/modules/flashcards.js";
import { SimulationModule } from "../src/modules/simulation.js";

describe("AnnalesModule", () => {
  it("returns CEPE maths papers", async () => {
    const mod = new AnnalesModule();
    const result = JSON.parse(await mod.handle({ level: "CEPE", subject: "mathematiques" }));
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("RevisionModule", () => {
  it("builds a revision plan", async () => {
    const mod = new RevisionModule();
    const result = JSON.parse(await mod.handle({ level: "BAC", examDate: "2026-07-15" }));
    expect(result.level).toBe("BAC");
    expect(Array.isArray(result.plan)).toBe(true);
    expect(result.totalDays).toBeGreaterThan(0);
  });
});

describe("FlashcardsModule", () => {
  it("returns CEPE maths flashcards", async () => {
    const mod = new FlashcardsModule();
    const result = JSON.parse(await mod.handle({ level: "CEPE", subject: "mathematiques" }));
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("SimulationModule", () => {
  it("returns a timed simulation", async () => {
    const mod = new SimulationModule();
    const result = JSON.parse(await mod.handle({ level: "CEPE", subject: "mathematiques", minutes: "30" }));
    expect(result.minutes).toBe(30);
    expect(Array.isArray(result.questions)).toBe(true);
  });
});
