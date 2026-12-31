import { Module, ModuleOptions } from "../core/agent.js";
import { ExamSubject, ExamLevel } from "../core/types.js";
import { getDb } from "../data/db.js";

export class FlashcardsModule extends Module {
  name = "flashcards";

  async handle(options: ModuleOptions): Promise<string> {
    const level = (options.level ?? "CEPE") as ExamLevel;
    const subject = (options.subject ?? "mathematiques") as ExamSubject;
    const db = getDb();
    const cards = db
      .prepare("SELECT front, back FROM flashcards WHERE level = ? AND subject = ?")
      .all(level, subject) as Array<{ front: string; back: string }>;
    return JSON.stringify(cards, null, 2);
  }
}
