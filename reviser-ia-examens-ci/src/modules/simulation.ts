import { Module, ModuleOptions } from "../core/agent.js";
import { ExamSubject, ExamLevel } from "../core/types.js";

const TIMED_QUIZ_BANK: Record<string, { text: string; options: { label: string; isCorrect: boolean }[]; points: number }[]> = {
  "CEPE-mathematiques": [
    { text: "Combien font 15 + 27 ?", options: [{ label: "35", isCorrect: false }, { label: "42", isCorrect: true }, { label: "45", isCorrect: false }], points: 1 },
    { text: "12² = ?", options: [{ label: "122", isCorrect: false }, { label: "142", isCorrect: false }, { label: "144", isCorrect: true }], points: 1 },
  ],
  "BAC-physique-chimie": [
    { text: "La vitesse du son dans l'air est d'environ :", options: [{ label: "340 m/s", isCorrect: true }, { label: "3 400 m/s", isCorrect: false }, { label: "34 000 m/s", isCorrect: false }], points: 1 },
  ],
};

export class SimulationModule extends Module {
  name = "simulation";

  async handle(options: ModuleOptions): Promise<string> {
    const level = options.level ?? "CEPE";
    const subject = options.subject ?? "mathematiques";
    const minutes = parseInt(String(options.minutes ?? "30"), 10);
    const questions = (TIMED_QUIZ_BANK[`${level}-${subject}`] ?? []).slice(0, 10);
    return JSON.stringify(
      {
        level,
        subject,
        minutes,
        questions: questions.map((q, i) => ({ index: i, text: q.text, options: q.options, points: q.points })),
        totalPoints: questions.reduce((s, q) => s + q.points, 0),
      },
      null,
      2
    );
  }
}
