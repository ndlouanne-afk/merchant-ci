import { describe, it, expect } from "vitest";
import { QCMModule } from "../src/modules/qcm.js";

describe("QCMModule", () => {
  it("returns CEPE maths questions", async () => {
    const mod = new QCMModule();
    const result = JSON.parse(await mod.handle({ level: "CEPE", subject: "mathematiques" }));
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((q: { level: string }) => q.level === "CEPE")).toBe(true);
  });

  it("getRandomQuiz returns requested count", () => {
    const mod = new QCMModule();
    const quiz = mod.getRandomQuiz("mathematiques", "CEPE", 1);
    expect(quiz.length).toBe(1);
  });
});
