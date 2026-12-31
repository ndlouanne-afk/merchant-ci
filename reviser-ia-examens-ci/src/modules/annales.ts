import { Module, ModuleOptions } from "../core/agent.js";
import { ExamSubject, ExamLevel } from "../core/types.js";
import { getDb } from "../data/db.js";

export class AnnalesModule extends Module {
  name = "annales";

  async handle(options: ModuleOptions): Promise<string> {
    const level = (options.level ?? "CEPE") as ExamLevel;
    const subject = (options.subject ?? "mathematiques") as ExamSubject;
    const db = getDb();
    const papers = db
      .prepare(
        `SELECT DISTINCT year, subject, level FROM annales WHERE level = ? AND subject = ? ORDER BY year DESC`
      )
      .all(level, subject) as Array<{ year: number; subject: string; level: string }>;

    const result = papers.map((p) => {
      const questions = db
        .prepare(
          `SELECT q.id, q.text, q.difficulty, q.points, q.explanation FROM questions q JOIN annales a ON q.id = a.question_id WHERE a.level = ? AND a.subject = ? AND a.year = ?`
        )
        .all(level, subject, p.year) as Array<{
          id: string;
          text: string;
          difficulty: "easy" | "medium" | "hard";
          points: number;
          explanation?: string;
        }>;
      return {
        year: p.year,
        subject: p.subject,
        level: p.level,
        questions: questions.map((q) => ({
          id: q.id,
          text: q.text,
          difficulty: q.difficulty,
          points: q.points,
          explanation: q.explanation,
        })),
      };
    });
    return JSON.stringify(result, null, 2);
  }
}
