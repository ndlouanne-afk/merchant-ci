import { ExamLevel, ExamSubject, Question, QuestionType, RevisionPlan, QuizResult } from "./types.js";

export interface ModuleOptions {
  level?: ExamLevel;
  subject?: ExamSubject;
  questionType?: QuestionType;
  count?: number;
  minutes?: number;
  examDate?: string;
}

export abstract class Module {
  abstract name: string;
  abstract handle(options: ModuleOptions): Promise<string>;
}

export class Agent {
  private modules: Map<string, Module> = new Map();

  use(module: Module): void {
    this.modules.set(module.name, module);
  }

  getModuleSync<T extends Module>(name: string): T | null {
    return this.modules.get(name) as T | null ?? null;
  }

  async bootstrap(): Promise<void> {
    // Base de données vide par défaut ; les modules chargent leurs données
  }

  async shutdown(): Promise<void> {
    this.modules.clear();
  }

  async run(name: string, options: ModuleOptions): Promise<string> {
    const module = this.modules.get(name);
    if (!module) throw new Error(`Module "${name}" introuvable`);
    return module.handle(options);
  }

  async quiz(subject: ExamSubject, level: ExamLevel, count: number): Promise<Question[]> {
    return [];
  }

  async revisionPlan(level: ExamLevel, examDate: string): Promise<RevisionPlan> {
    return {
      level,
      examDate,
      totalDays: 0,
      dailyStudyHours: 2,
      plan: [],
    };
  }

  async quizResult(quizId: string): Promise<QuizResult> {
    return {
      quizId,
      score: 0,
      total: 0,
      percentage: 0,
      correctCount: 0,
      incorrectCount: 0,
      timeSpentSeconds: 0,
      answers: [],
    };
  }
}
