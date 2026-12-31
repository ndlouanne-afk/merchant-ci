import { Module, ModuleOptions } from "../core/agent.js";
import { Question, ExamSubject, ExamLevel } from "../core/types.js";
import { getDb } from "../data/db.js";

export class QCMModule extends Module {
  name = "qcm";

  async handle(options: ModuleOptions): Promise<string> {
    const subject = (options.subject ?? "mathematiques") as ExamSubject;
    const level = (options.level ?? "CEPE") as ExamLevel;
    const count = options.count ? Number(options.count) : undefined;
    const questions = this.getQuestions(subject, level, count);
    return JSON.stringify(questions, null, 2);
  }

  getQuestions(subject: ExamSubject, level: ExamLevel, count?: number): Question[] {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT id, subject, level, type, text, difficulty, points, explanation FROM questions WHERE subject = ? AND level = ?`
      )
      .all(subject, level) as Array<{
        id: string;
        subject: ExamSubject;
        level: ExamLevel;
        type: string;
        text: string;
        difficulty: "easy" | "medium" | "hard";
        points: number;
        explanation?: string;
      }>;

    const questions: Question[] = rows.map((r) => {
      const options = db
        .prepare("SELECT id, label, is_correct AS isCorrect, explanation FROM options WHERE question_id = ?")
        .all(r.id) as Array<{
          id: number;
          label: string;
          isCorrect: number;
          explanation?: string;
        }>;
      return {
        id: r.id,
        subject: r.subject,
        level: r.level,
        type: r.type as any,
        text: r.text,
        options: options.map((o) => ({
          id: String(o.id),
          label: o.label,
          isCorrect: o.isCorrect === 1,
          explanation: o.explanation,
        })),
        difficulty: r.difficulty,
        points: r.points,
        explanation: r.explanation,
      };
    });

    if (count !== undefined) {
      const shuffled = [...questions].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count);
    }
    return questions;
  }

  getRandomQuiz(subject: ExamSubject, level: ExamLevel, count: number): Question[] {
    return this.getQuestions(subject, level, count);
  }
}
