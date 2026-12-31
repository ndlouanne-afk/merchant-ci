import { getDb } from "../src/data/db.js";

const questions: any[] = [
  { id: "math-qcm-001", subject: "mathematiques", level: "CEPE", type: "qcm", text: "Quel est le résultat de 7 × 8 ?", difficulty: "easy", points: 1, explanation: "7 × 8 = 56", options: ["54", "56", "63", "64"], correct: 1 },
  { id: "math-qcm-002", subject: "mathematiques", level: "CEPE", type: "qcm", text: "Quel est le PGCD de 12 et 18 ?", difficulty: "medium", points: 2, explanation: "Le PGCD de 12 et 18 est 6.", options: ["2", "3", "6", "9"], correct: 2 },
  { id: "fr-qcm-001", subject: "français", level: "CEPE", type: "qcm", text: "Quel est le synonyme de 'courageux' ?", difficulty: "easy", points: 1, explanation: "'Vaillant' signifie courageux.", options: ["Peureux", "Vaillant", "Paresseux", "Timide"], correct: 1 },
  { id: "hist-qcm-001", subject: "histoire-geographie", level: "BEPC", type: "qcm", text: "En quelle année la Côte d'Ivoire a obtenu son indépendance ?", difficulty: "easy", points: 1, explanation: "La Côte d'Ivoire a obtenu son indépendance le 7 août 1960.", options: ["1958", "1960", "1962", "1965"], correct: 1 },
  { id: "phys-qcm-001", subject: "physique-chimie", level: "BAC", type: "qcm", text: "Quelle est la formule de l'énergie cinétique ?", difficulty: "medium", points: 2, explanation: "L'énergie cinétique est E = ½mv².", options: ["E = mgh", "E = ½mv²", "E = mc²", "E = ½mv"], correct: 1 },
];

const flashcards: any[] = [
  { level: "CEPE", subject: "mathematiques", front: "PGCD de 12 et 18 ?", back: "6" },
  { level: "CEPE", subject: "mathematiques", front: "7 × 8 = ?", back: "56" },
  { level: "CEPE", subject: "français", front: "Synonyme de 'courageux' ?", back: "Vaillant" },
  { level: "BEPC", subject: "histoire-geographie", front: "Date d'indépendance de la Côte d'Ivoire ?", back: "7 août 1960" },
  { level: "BEPC", subject: "histoire-geographie", front: "Capitale de la Côte d'Ivoire ?", back: "Yamoussoukro" },
  { level: "BAC", subject: "physique-chimie", front: "Formule de l'énergie cinétique ?", back: "E = ½mv²" },
  { level: "BAC", subject: "physique-chimie", front: "Formule du poids ?", back: "P = mg" },
];

const db = getDb();

const insAnn = db.prepare(
  "INSERT INTO annales (id, year, subject, level, question_id, question_number) VALUES (?, ?, ?, ?, ?, ?)"
);

const insQ = db.prepare(
  "INSERT INTO questions (id, subject, level, type, text, difficulty, points, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
);
const insO = db.prepare(
  "INSERT INTO options (question_id, label, is_correct) VALUES (?, ?, ?)"
);
const insF = db.prepare(
  "INSERT INTO flashcards (level, subject, front, back) VALUES (?, ?, ?, ?)"
);

const seedAll = () => {
  const run = db.transaction(() => {
    insQ.run("math-qcm-001", "mathematiques", "CEPE", "qcm", "Quel est le résultat de 7 × 8 ?", "easy", 1, "7 × 8 = 56");
    insO.run("math-qcm-001", "54", 0);
    insO.run("math-qcm-001", "56", 1);
    insO.run("math-qcm-001", "63", 0);
    insO.run("math-qcm-001", "64", 0);

    insQ.run("math-qcm-002", "mathematiques", "CEPE", "qcm", "Quel est le PGCD de 12 et 18 ?", "medium", 2, "Le PGCD de 12 et 18 est 6.");
    insO.run("math-qcm-002", "2", 0);
    insO.run("math-qcm-002", "3", 0);
    insO.run("math-qcm-002", "6", 1);
    insO.run("math-qcm-002", "9", 0);

    insQ.run("fr-qcm-001", "français", "CEPE", "qcm", "Quel est le synonyme de 'courageux' ?", "easy", 1, "'Vaillant' signifie courageux.");
    insO.run("fr-qcm-001", "Peureux", 0);
    insO.run("fr-qcm-001", "Vaillant", 1);
    insO.run("fr-qcm-001", "Paresseux", 0);
    insO.run("fr-qcm-001", "Timide", 0);

    insQ.run("hist-qcm-001", "histoire-geographie", "BEPC", "qcm", "En quelle année la Côte d'Ivoire a obtenu son indépendance ?", "easy", 1, "La Côte d'Ivoire a obtenu son indépendance le 7 août 1960.");
    insO.run("hist-qcm-001", "1958", 0);
    insO.run("hist-qcm-001", "1960", 1);
    insO.run("hist-qcm-001", "1962", 0);
    insO.run("hist-qcm-001", "1965", 0);

    insQ.run("phys-qcm-001", "physique-chimie", "BAC", "qcm", "Quelle est la formule de l'énergie cinétique ?", "medium", 2, "L'énergie cinétique est E = ½mv².");
    insO.run("phys-qcm-001", "E = mgh", 0);
    insO.run("phys-qcm-001", "E = ½mv²", 1);
    insO.run("phys-qcm-001", "E = mc²", 0);
    insO.run("phys-qcm-001", "E = ½mv", 0);

    insAnn.run("a-1", 2023, "mathematiques", "CEPE", "math-qcm-001", 1);
    insAnn.run("a-2", 2023, "mathematiques", "CEPE", "math-qcm-002", 2);
    insAnn.run("a-3", 2022, "français", "CEPE", "fr-qcm-001", 1);
    insAnn.run("a-4", 2023, "histoire-geographie", "BEPC", "hist-qcm-001", 1);
    insAnn.run("a-5", 2023, "physique-chimie", "BAC", "phys-qcm-001", 1);

    for (const f of flashcards) {
      insF.run(f.level, f.subject, f.front, f.back);
    }
  });
  run();
  console.log("Seed terminé : 5 questions, 20 options, 7 flashcards.");
};

seedAll();
