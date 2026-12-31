import express, { Request, Response } from 'express';
import { Agent } from './core/agent.js';
import { QCMModule } from './modules/qcm.js';
import { AnnalesModule } from './modules/annales.js';
import { RevisionModule } from './modules/revision.js';
import { FlashcardsModule } from './modules/flashcards.js';
import { SimulationModule } from './modules/simulation.js';
import { registerPaymentRoutes } from './modules/payment.js';
import { ExamLevel, ExamSubject } from './core/types.js';
import { getDb } from './data/db.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const agent = new Agent();
agent.use(new QCMModule());
agent.use(new AnnalesModule());
agent.use(new RevisionModule());
agent.use(new FlashcardsModule());
agent.use(new SimulationModule());

app.use(express.json());
app.use(express.static(join(__dirname, '../dist-client')));
registerPaymentRoutes(app);

app.get('/api/qcm', async (req: Request, res: Response) => {
  try {
    const { level = 'CEPE', subject = 'mathematiques', count = '5' } = req.query;
    const result = await agent.run('qcm', {
        level: level as ExamLevel,
        subject: subject as ExamSubject,
        count: parseInt(count as string)
    });
    res.json(JSON.parse(result));
  } catch (err: any) {
    // Server CLI may not be running - provide helpful message
    if (err.message?.includes('ECONNREFUSED') || err.message?.includes('ENOTFOUND')) {
      res.status(503).json({
        error: 'Serveur non disponible. Veuillez vous assurer que le serveur IA est démarré.',
        hint: 'Exécutez `npm run dev` pour démarrer le serveur, ou utilisez le mode démo en cliquant sur "DÉMO" dans l\'interface.'
      });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

app.get('/api/stats', async (req: Request, res: Response) => {
  try {
    // Statistiques réelles depuis la base de données
    const db = getDb();
    const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number };
    const totalFlashcards = db.prepare('SELECT COUNT(*) as c FROM flashcards').get() as { c: number };
    const subjects = db.prepare('SELECT COUNT(DISTINCT subject) as c FROM questions').get() as { c: number };
    res.json({ totalQuestions: totalQuestions.c, subjects: subjects.c, flashcards: totalFlashcards.c });
  } catch (err: any) {
    if (err.message?.includes('ECONNREFUSED') || err.message?.includes('ENOTFOUND')) {
      res.status(503).json({
        error: 'Serveur non disponible. Le serveur IA doit être démarré.',
        hint: 'Exécutez `npm run dev` pour démarrer le serveur.'
      });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

app.get('/api/flashcards', async (req: Request, res: Response) => {
  try {
    const { level = 'CEPE', subject = 'mathematiques' } = req.query;
    const result = await agent.run('flashcards', {
      level: level as ExamLevel,
      subject: subject as ExamSubject,
    });
    res.json(JSON.parse(result));
  } catch (err: any) {
    if (err.message?.includes('ECONNREFUSED') || err.message?.includes('ENOTFOUND')) {
      res.status(503).json({
        error: 'Serveur non disponible. Le serveur IA doit être démarré.',
        hint: 'Exécutez `npm run dev` pour démarrer le serveur, ou utilisez le mode démo.'
      });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Teacher Authentication & Question Management APIs
app.post('/api/teacher/login', (req: Request, res: Response) => {
  try {
    // Mode gratuit : toute personne peut accéder au panneau d'administration
    const token = 'teacher-' + Date.now();
    res.json({ success: true, teacher: { id: 1, name: 'Enseignant' }, token });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teacher/questions', (req: Request, res: Response) => {
  try {
    const { level, subject, text, explanation, options } = req.body;
    if (!level || !subject || !text || !options || !Array.isArray(options)) {
      return res.status(400).json({ error: 'Données incomplètes' });
    }
    const db = getDb();
    const qId = 't_q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);

    const insertQ = db.prepare('INSERT INTO questions (id, subject, level, type, text, difficulty, points, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    insertQ.run(qId, subject, level, 'qcm', text, 'moyen', 1, explanation || '');

    const insertOpt = db.prepare('INSERT INTO options (question_id, label, is_correct, explanation) VALUES (?, ?, ?, ?)');
    for (const opt of options) {
      insertOpt.run(qId, opt.label, opt.isCorrect ? 1 : 0, opt.explanation || '');
    }

    res.json({ success: true, questionId: qId, message: 'Question ajoutée avec succès' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/questions', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const questions = db.prepare('SELECT * FROM questions ORDER BY id DESC LIMIT 50').all();
    res.json({ success: true, questions });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
