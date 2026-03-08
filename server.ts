import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("physio.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    role TEXT DEFAULT 'patient'
  );

  CREATE TABLE IF NOT EXISTS assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER,
    symptoms TEXT,
    audio_data TEXT,
    video_data TEXT,
    diagnosis TEXT,
    exercise_plan TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER,
    date DATE DEFAULT CURRENT_DATE,
    pain_level INTEGER,
    mobility_score INTEGER,
    notes TEXT
  );
`);

// Seed data if empty
const patientCount = db.prepare("SELECT COUNT(*) as count FROM patients").get() as { count: number };
if (patientCount.count === 0) {
  db.prepare("INSERT INTO patients (name, email, role) VALUES (?, ?, ?)").run("John Doe", "john@example.com", "patient");
  db.prepare("INSERT INTO patients (name, email, role) VALUES (?, ?, ?)").run("Dr. Smith", "smith@physio.com", "doctor");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get("/api/patients", (req, res) => {
    const patients = db.prepare("SELECT * FROM patients WHERE role = 'patient'").all();
    res.json(patients);
  });

  app.get("/api/assessments/:patientId", (req, res) => {
    const assessments = db.prepare("SELECT * FROM assessments WHERE patient_id = ? ORDER BY created_at DESC").all(req.params.patientId);
    res.json(assessments);
  });

  app.post("/api/assessments", (req, res) => {
    const { patientId, symptoms, audioData, videoData, diagnosis, exercisePlan } = req.body;
    const result = db.prepare(`
      INSERT INTO assessments (patient_id, symptoms, audio_data, video_data, diagnosis, exercise_plan)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(patientId, symptoms, audioData, videoData, diagnosis, exercisePlan);
    res.json({ id: result.lastInsertRowid });
  });

  app.get("/api/progress/:patientId", (req, res) => {
    const progress = db.prepare("SELECT * FROM progress WHERE patient_id = ? ORDER BY date DESC").all(req.params.patientId);
    res.json(progress);
  });

  app.post("/api/progress", (req, res) => {
    const { patientId, painLevel, mobilityScore, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO progress (patient_id, pain_level, mobility_score, notes)
      VALUES (?, ?, ?, ?)
    `).run(patientId, painLevel, mobilityScore, notes);
    res.json({ id: result.lastInsertRowid });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
