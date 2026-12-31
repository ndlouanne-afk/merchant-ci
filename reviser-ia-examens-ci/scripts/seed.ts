import { getDb } from "../src/data/db.js";

const extraQuestions: any[] = [
  // CEPE Mathématiques
  {
    id: "cepe-math-003",
    subject: "mathematiques",
    level: "CEPE",
    type: "qcm",
    text: "Un champ rectangulaire mesure 40 m de long et 25 m de large. Quel est son périmètre ?",
    difficulty: "easy",
    points: 1,
    explanation: "Le périmètre d'un rectangle est P = (longueur + largeur) × 2 = (40 + 25) × 2 = 65 × 2 = 130 m.",
    options: [
      { label: "100 m", isCorrect: false },
      { label: "130 m", isCorrect: true },
      { label: "1000 m²", isCorrect: false },
      { label: "65 m", isCorrect: false }
    ]
  },
  {
    id: "cepe-math-004",
    subject: "mathematiques",
    level: "CEPE",
    type: "qcm",
    text: "Convertis 3 kg et 500 g en grammes.",
    difficulty: "medium",
    points: 2,
    explanation: "1 kg = 1000 g, donc 3 kg = 3000 g. 3000 g + 500 g = 3500 g.",
    options: [
      { label: "3050 g", isCorrect: false },
      { label: "3500 g", isCorrect: true },
      { label: "350 g", isCorrect: false },
      { label: "30050 g", isCorrect: false }
    ]
  },
  // CEPE Français
  {
    id: "cepe-fr-002",
    subject: "français",
    level: "CEPE",
    type: "qcm",
    text: "Dans la phrase 'Le petit chat noir dort sur le tapis', quel est l'adjectif qualificatif ?",
    difficulty: "easy",
    points: 1,
    explanation: "'petit' et 'noir' qualifient le nom 'chat', ce sont des adjectifs qualificatifs.",
    options: [
      { label: "chat", isCorrect: false },
      { label: "dort", isCorrect: false },
      { label: "noir", isCorrect: true },
      { label: "tapis", isCorrect: false }
    ]
  },
  {
    id: "cepe-fr-003",
    subject: "français",
    level: "CEPE",
    type: "qcm",
    text: "Quel est le temps du verbe dans la phrase : 'Demain, nous irons à Abidjan' ?",
    difficulty: "easy",
    points: 1,
    explanation: "'irons' est le verbe aller conjugué au futur simple de l'indicatif.",
    options: [
      { label: "Présent de l'indicatif", isCorrect: false },
      { label: "Imparfait", isCorrect: false },
      { label: "Futur simple", isCorrect: true },
      { label: "Passé composé", isCorrect: false }
    ]
  },

  // BEPC Mathématiques
  {
    id: "bepc-math-001",
    subject: "mathematiques",
    level: "BEPC",
    type: "qcm",
    text: "Développe et réduis l'expression : A = (x + 3)²",
    difficulty: "medium",
    points: 2,
    explanation: "Identité remarquable (a + b)² = a² + 2ab + b². Ici x² + 2(x)(3) + 3² = x² + 6x + 9.",
    options: [
      { label: "x² + 9", isCorrect: false },
      { label: "x² + 6x + 9", isCorrect: true },
      { label: "x² + 3x + 9", isCorrect: false },
      { label: "2x + 6", isCorrect: false }
    ]
  },
  {
    id: "bepc-math-002",
    subject: "mathematiques",
    level: "BEPC",
    type: "qcm",
    text: "Dans un triangle ABC rectangle en A, si AB = 3 cm et AC = 4 cm, quelle est la longueur de l'hypoténuse BC ?",
    difficulty: "easy",
    points: 1,
    explanation: "D'après le théorème de Pythagore : BC² = AB² + AC² = 3² + 4² = 9 + 16 = 25. Donc BC = 5 cm.",
    options: [
      { label: "5 cm", isCorrect: true },
      { label: "7 cm", isCorrect: false },
      { label: "12 cm", isCorrect: false },
      { label: "25 cm", isCorrect: false }
    ]
  },
  // BEPC Histoire-Géo
  {
    id: "bepc-hist-002",
    subject: "histoire-geographie",
    level: "BEPC",
    type: "qcm",
    text: "Quel est le fleuve le plus long de la Côte d'Ivoire parmi les suivants ?",
    difficulty: "medium",
    points: 2,
    explanation: "Le Bandama est le fleuve le plus long de la Côte d'Ivoire (environ 950 km).",
    options: [
      { label: "La Comoé", isCorrect: false },
      { label: "Le Bandama", isCorrect: true },
      { label: "Le Sassandra", isCorrect: false },
      { label: "Le Cavally", isCorrect: false }
    ]
  },

  // BAC Mathématiques
  {
    id: "bac-math-001",
    subject: "mathematiques",
    level: "BAC",
    type: "qcm",
    text: "Quelle est la dérivée de la fonction f(x) = e^(2x) ?",
    difficulty: "medium",
    points: 2,
    explanation: "La dérivée de e^(u(x)) est u'(x)e^(u(x)). Ici u(x) = 2x donc u'(x) = 2, d'où 2e^(2x).",
    options: [
      { label: "e^(2x)", isCorrect: false },
      { label: "2e^(2x)", isCorrect: true },
      { label: "2xe^(2x)", isCorrect: false },
      { label: "1/(2x) e^(2x)", isCorrect: false }
    ]
  },
  {
    id: "bac-math-002",
    subject: "mathematiques",
    level: "BAC",
    type: "qcm",
    text: "Quelle est la limite de ln(x) quand x tend vers +∞ ?",
    difficulty: "easy",
    points: 1,
    explanation: "La fonction logarithme népérien tend vers +∞ lorsque x tend vers +∞.",
    options: [
      { label: "0", isCorrect: false },
      { label: "1", isCorrect: false },
      { label: "+∞", isCorrect: true },
      { label: "-∞", isCorrect: false }
    ]
  },
  // BAC Physique-Chimie
  {
    id: "bac-phys-002",
    subject: "physique-chimie",
    level: "BAC",
    type: "qcm",
    text: "Quel est le pH d'une solution aqueuse neutre à 25 °C ?",
    difficulty: "easy",
    points: 1,
    explanation: "À 25 °C, la neutralité acido-basique correspond à un pH égal à 7.",
    options: [
      { label: "0", isCorrect: false },
      { label: "7", isCorrect: true },
      { label: "14", isCorrect: false },
      { label: "1", isCorrect: false }
    ]
  }
];

const extraFlashcards: any[] = [
  { level: "CEPE", subject: "mathematiques", front: "Périmètre du rectangle ?", back: "(Longueur + largeur) × 2" },
  { level: "CEPE", subject: "mathematiques", front: "Aire du carré ?", back: "Côté × Côté" },
  { level: "CEPE", subject: "français", front: "Qu'est-ce qu'un adjectif ?", back: "Mot qui qualifie le nom" },
  { level: "BEPC", subject: "mathematiques", front: "Théorème de Pythagore ?", back: "AB² + AC² = BC² (dans rectangle en A)" },
  { level: "BEPC", subject: "mathematiques", front: "Identité remarquable (a+b)² ?", back: "a² + 2ab + b²" },
  { level: "BEPC", subject: "histoire-geographie", front: "Fleuve le plus long de CI ?", back: "Le Bandama (~950 km)" },
  { level: "BAC", subject: "mathematiques", front: "Dérivée de e^(ux) ?", back: "u'e^(ux)" },
  { level: "BAC", subject: "physique-chimie", front: "pH d'une solution neutre à 25°C ?", back: "pH = 7" },
  { level: "BAC", subject: "physique-chimie", front: "Loi de Newton (2e loi) ?", back: "ΣF = m × a" }
];

const db = getDb();

const insertData = () => {
  const run = db.transaction(() => {
    const insQ = db.prepare(
      "INSERT OR IGNORE INTO questions (id, subject, level, type, text, difficulty, points, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insO = db.prepare(
      "INSERT INTO options (question_id, label, is_correct) VALUES (?, ?, ?)"
    );
    const insF = db.prepare(
      "INSERT INTO flashcards (level, subject, front, back) VALUES (?, ?, ?, ?)"
    );

    for (const q of extraQuestions) {
      insQ.run(q.id, q.subject, q.level, q.type, q.text, q.difficulty, q.points, q.explanation);
      for (const opt of q.options) {
        insO.run(q.id, opt.label, opt.isCorrect ? 1 : 0);
      }
    }

    for (const f of extraFlashcards) {
      insF.run(f.level, f.subject, f.front, f.back);
    }
  });

  run();
  console.log("Base de données enrichie avec succès !");
};

insertData();
