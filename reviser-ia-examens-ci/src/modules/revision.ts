import { Module, ModuleOptions } from "../core/agent.js";
import { ExamSubject, ExamLevel, RevisionPlan } from "../core/types.js";

const SUBJECTS: ExamSubject[] = [
  "mathematiques",
  "français",
  "physique-chimie",
  "histoire-geographie",
  "français_litteraire",
  "anglais",
  "informatique",
  "economie_gestion",
  "chimie",
  "philosophie",
  "svt",
  "physique",
];

const DAYS_PER_SUBJECT = 3;

export class RevisionModule extends Module {
  name = "revision";

  async handle(options: ModuleOptions): Promise<string> {
    const level = options.level ?? "CEPE";
    const examDate = options.examDate as string ?? "";
    return JSON.stringify(this.buildPlan(level, examDate), null, 2);
  }

  buildPlan(level: ExamLevel, examDate: string): RevisionPlan {
    const end = new Date(examDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    const totalDays = Math.max(1, Math.round((end.getTime() - today.getTime()) / 86400000));
    const dailyStudyHours = 2;
    const plan: { day: number; date: string; topicId: string; hours: number; activities: { type: string; topicId: string; questionCount: number; timeMinutes: number }[] }[] = [];
    let day = 1;
    let current = new Date(today);
    for (const subject of SUBJECTS) {
      for (let i = 0; i < DAYS_PER_SUBJECT && day <= totalDays; i++) {
        const date = new Date(current);
        plan.push({
          day,
          date: date.toISOString().slice(0, 10),
          topicId: `${level}-${subject}`,
          hours: dailyStudyHours,
          activities: [
            { type: "quiz", topicId: `${level}-${subject}`, questionCount: 10, timeMinutes: 20 },
            { type: "flashcard", topicId: `${level}-${subject}`, questionCount: 0, timeMinutes: 10 },
          ],
        });
        current.setDate(current.getDate() + 1);
        day++;
      }
    }
    return { level, examDate, totalDays, dailyStudyHours, plan } as RevisionPlan;
  }
}
