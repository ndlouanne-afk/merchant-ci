import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { getDb } from "../src/data/db.js";

// Resolve the markdown directory from the project structure
// This points to the Claude session outputs directory
const MARKDOWN_ROOT = path.resolve(
  "C:\\Users\\dfg\\AppData\\Local\\Claude-3p\\local-agent-mode-sessions",
  "b661f55f",
  "00000000",
  "14ee8086",
  "outputs"
);

// Map filename prefixes to (subject, level)
const FILE_MAP: Record<string, { subject: string; level: string }> = {
  maths_bepc: { subject: "mathematiques", level: "BEPC" },
  maths_bac: { subject: "mathematiques", level: "BAC" },
  francais_bepc: { subject: "français", level: "BEPC" },
  francais_bac: { subject: "français", level: "BAC" },
  anglais_bepc: { subject: "anglais", level: "BEPC" },
 anglais_bepc: { subject: "anglais", level: "BEPC" },
  histoire_geo_bepc: { subject: "histoire-geographie", level: "BEPC" },
  histoire_geo_bac: { subject: "histoire-geographie", level: "BAC" },
  physique_chimie_bepc: { subject: "physique-chimie", level: "BEPC" },
  physique_bac: { subject: "physique", level: "BAC" },
  svt_bepc: { subject: "svt", level: "BEPC" },
  svt_bac: { subject: "svt", level: "BAC" },
  chimie_bac: { subject: "chimie", level: "BAC" },
  philosophie_bac: { subject: "philosophie", level: "BAC" },
};

// Discover all .md files
const mdFiles = fs.readdirSync(MARKDOWN_ROOT).filter(f => f.endsWith(".md"));

interface ParsedQuestion {
  id: string;
  subject: string;
  level: string;
  text: string;
  options: { label: string; isCorrect: boolean }[];
  explanation?: string;
}

function parseQuestionsFromMd(fileContent: string, subject: string, level: string): ParsedQuestion[] {
  const questions: ParsedQuestion[] = [];

  const lines = fileContent.split("\n");

  let currentQuestionText = "";
  let currentOptions: { label: string; text: string; isCorrect?: boolean }[] = [];
  let inQuestion = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Check for new question number at start of line (e.g., "1.", "2)")
    const questionNumMatch = trimmed.match(/^(\d+)[.)]\s*(.*)$/);
    if (questionNumMatch) {
      // If we were building a question, save the previous one
      if (inQuestion && currentQuestionText && currentOptions.length > 0) {
        const correctLabel = currentOptions.find(o => o.isCorrect)?.label ||
          (currentOptions.length > 0 ? currentOptions[0].label : undefined);

        questions.push({
          id: `${level}-${subject}-q${String(questions.length + 1).padStart(3, '0')}`,
          subject,
          level,
          text: currentQuestionText.trim(),
          options: currentOptions.map(o => ({
            label: o.label,
            isCorrect: o.isCorrect || o.label === correctLabel,
          })),
          explanation: currentOptions.find(o => o.isCorrect)?.explanation,
        });
      }

      inQuestion = true;
      currentOptions = [];
      currentQuestionText = questionNumMatch[2].trim();
    } else if (inQuestion && /^[a-d]\)/.test(trimmed)) {
      // Option line like "a) texte" or "A) texte"
      const optMatch = trimmed.match(/^([a-dA-D])\)\s*(.*)$/);
      if (optMatch) {
        const label = optMatch[1].toLowerCase();
        const text = optMatch[2].trim();

        // Check if next line contains "Réponse :" or "Answer:"
        let isCorrect = false;
        let explanation = "";

        currentOptions.push({ label, text, isCorrect: false, explanation });
      }
    } else if (inQuestion && trimmed.startsWith("Réponse :")) {
      // Extract the answer from "Réponse : a) texte" or "Réponse : b) texte" etc.
      const answerMatch = trimmed.match(/Réponse\s*:\s*([a-d])\)/i);
      if (answerMatch) {
        const correctLabel = answerMatch[1].toLowerCase();
        if (currentOptions.length > 0) {
          const existing = currentOptions.find(o => o.label === correctLabel);
          if (existing) existing.isCorrect = true;
          else currentOptions.push({ label: correctLabel, isCorrect: true, explanation: "" });
        }
      }
    } else if (inQuestion && trimmed.startsWith("Answer:")) {
      // English format: "Answer: b) goes"
      const answerMatch = trimmed.match(/Answer:\s*([a-d])\)?\s*(.*)/i);
      if (answerMatch) {
        const correctLabel = answerMatch[1].toLowerCase();
        if (currentOptions.length > 0) {
          const existing = currentOptions.find(o => o.label === correctLabel);
          if (existing) existing.isCorrect = true;
          else currentOptions.push({ label: correctLabel, isCorrect: true, explanation: "" });
        }
      }
    }
  }

  // Save last question
  if (inQuestion && currentQuestionText && currentOptions.length > 0) {
    const correctLabel = currentOptions.find(o => o.isCorrect)?.label ||
      (currentOptions.length > 0 ? currentOptions[0].label : undefined);

    questions.push({
      id: `${level}-${subject}-q${String(questions.length + 1).padStart(3, '0')}`,
      subject,
      level,
      text: currentQuestionText.trim(),
      options: currentOptions.map(o => ({
        label: o.label,
        isCorrect: o.isCorrect || o.label === correctLabel,
      })),
      explanation: currentOptions.find(o => o.isCorrect)?.explanation,
    });
  }

  return questions;
}

const db = getDb();

let totalQuestions = 0;
let totalInserted = 0;

for (const mdFile of mdFiles) {
  // Extract subject/level from filename
  const match = mdFile.match(/^([a-z_]+)_([a-z_]+)\.md$/);
  if (!match) {
    console.log(`Skipping ${mdFile}: filename pattern doesn't match`);
    continue;
  }

  const prefix = match[1];
  const suffix = match[2];

  const fileMapEntry = Object.entries(FILE_MAP).find(([key]) => key === prefix);
  if (!fileMapEntry) {
    console.log(`Skipping ${mdFile}: unknown prefix "${prefix}"`);
    continue;
  }

  const { subject, level } = fileMapEntry[1];
  const filePath = path.join(MARKDOWN_ROOT, mdFile);

  try {
    const content = fs.readFileSync(filePath, "utf-8");
    const questions = parseQuestionsFromMd(content, subject, level);

    console.log(`Processing ${mdFile}: ${questions.length} questions`);

    // Insert each question and its options in a transaction
    const transaction = db.transaction(() => {
      for (const q of questions) {
        // Insert question
        const questionResult = db.prepare(
          `INSERT INTO questions (id, subject, level, type, text, difficulty, points, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          q.id,
          subject,
          level,
          "qcm",
          q.text,
          "medium",
          1,
          q.explanation || null
        );

        // Insert options
        for (const opt of q.options) {
          db.prepare(
            `INSERT INTO options (question_id, label, is_correct) VALUES (?, ?, ?)`
          ).run(q.id, opt.label, opt.isCorrect ? 1 : 0);
        }

        totalInserted++;
      }
    });

    transaction();
    totalQuestions += questions.length;
  } catch (err) {
    console.error(`Error processing ${mdFile}:`, err);
  }
}

console.log(`\nImport terminé : ${totalQuestions} questions total, ${totalInserted} insérées en BDD`);