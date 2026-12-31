export type ExamLevel = "CEPE" | "BEPC" | "BAC" | "BTS";

export type ExamSubject =
  | "mathematiques"
  | "français"
  | "physique-chimie"
  | "histoire-geographie"
  | "français_litteraire"
  | "anglais"
  | "informatique"
  | "economie_gestion"
  | "chimie"
  | "philosophie"
  | "svt"
  | "physique";

export type QuestionType =
  | "qcm"
  | "vrai_faux"
  | "question_ouverte"
  | "exercice"
  | "cas_pratique";

export interface AnswerOption {
  label: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface Question {
  id: string;
  subject: ExamSubject;
  level: ExamLevel;
  type: QuestionType;
  text: string;
  options?: AnswerOption[];
  solution?: string;
  explanation?: string;
  difficulty: "easy" | "medium" | "hard";
  points: number;
}

export interface Topic {
  id: string;
  subject: ExamSubject;
  level: ExamLevel;
  name: string;
  questions: Question[];
}

export interface QuizResult {
  quizId: string;
  score: number;
  total: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  timeSpentSeconds: number;
  answers: { questionId: string; selectedOptionId?: string; correct: boolean }[];
}

export interface RevisionPlan {
  level: ExamLevel;
  examDate: string;
  totalDays: number;
  dailyStudyHours: number;
  plan: DayPlan[];
}

export interface DayPlan {
  day: number;
  date: string;
  topicId: string;
  hours: number;
  activities: Activity[];
}

export interface Activity {
  type: "quiz" | "annales" | "flashcard" | "exercice" | "simulation";
  topicId: string;
  questionCount: number;
  timeMinutes: number;
}
