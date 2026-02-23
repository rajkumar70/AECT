import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("attendance.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_number TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    department_id INTEGER,
    semester INTEGER,
    FOREIGN KEY (department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    date TEXT NOT NULL,
    status TEXT CHECK(status IN ('present', 'absent', 'late')),
    subject TEXT,
    FOREIGN KEY (student_id) REFERENCES students(id)
  );
`);

// Seed initial data if empty
const deptCount = db.prepare("SELECT COUNT(*) as count FROM departments").get() as { count: number };
if (deptCount.count === 0) {
  const insertDept = db.prepare("INSERT INTO departments (name) VALUES (?)");
  ["Computer Science", "Mechanical", "Civil", "Electronics", "Electrical"].forEach(dept => insertDept.run(dept));

  const insertStudent = db.prepare("INSERT INTO students (roll_number, name, department_id, semester) VALUES (?, ?, ?, ?)");
  insertStudent.run("CS2024001", "Rahul Sharma", 1, 4);
  insertStudent.run("CS2024002", "Priya Patel", 1, 4);
  insertStudent.run("CS2024003", "Aniket Deshmukh", 1, 4);
  insertStudent.run("CS2024004", "Snehal Patil", 1, 4);
  insertStudent.run("ME2024001", "Amit Singh", 2, 4);
  insertStudent.run("ME2024002", "Vikram Rathore", 2, 4);
  insertStudent.run("CE2024001", "Sanjay Gupta", 3, 4);
  insertStudent.run("EX2024001", "Neha Kulkarni", 4, 4);
  insertStudent.run("EE2024001", "Pankaj More", 5, 4);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/students", (req, res) => {
    const students = db.prepare(`
      SELECT s.*, d.name as department_name 
      FROM students s 
      JOIN departments d ON s.department_id = d.id
    `).all();
    res.json(students);
  });

  app.get("/api/departments", (req, res) => {
    const depts = db.prepare("SELECT * FROM departments").all();
    res.json(depts);
  });

  app.get("/api/attendance", (req, res) => {
    const { date, department_id } = req.query;
    let query = `
      SELECT a.*, s.name as student_name, s.roll_number 
      FROM attendance a 
      JOIN students s ON a.student_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (date) {
      query += " AND a.date = ?";
      params.push(date);
    }
    if (department_id) {
      query += " AND s.department_id = ?";
      params.push(department_id);
    }
    const attendance = db.prepare(query).all(...params);
    res.json(attendance);
  });

  app.post("/api/attendance", (req, res) => {
    const { records, date, subject } = req.body; // records: [{student_id, status}]
    const insert = db.prepare("INSERT INTO attendance (student_id, date, status, subject) VALUES (?, ?, ?, ?)");
    const update = db.prepare("UPDATE attendance SET status = ? WHERE student_id = ? AND date = ? AND subject = ?");
    const check = db.prepare("SELECT id FROM attendance WHERE student_id = ? AND date = ? AND subject = ?");

    const transaction = db.transaction((recs: any[]) => {
      for (const rec of recs) {
        const existing = check.get(rec.student_id, date, subject);
        if (existing) {
          update.run(rec.status, rec.student_id, date, subject);
        } else {
          insert.run(rec.student_id, date, rec.status, subject);
        }
      }
    });

    transaction(records);
    res.json({ success: true });
  });

  app.get("/api/stats", (req, res) => {
    const totalStudents = db.prepare("SELECT COUNT(*) as count FROM students").get() as any;
    const today = new Date().toISOString().split('T')[0];
    const presentToday = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status = 'present'").get(today) as any;
    
    const deptStats = db.prepare(`
      SELECT d.name, COUNT(s.id) as student_count,
      (SELECT COUNT(*) FROM attendance a JOIN students s2 ON a.student_id = s2.id WHERE s2.department_id = d.id AND a.status = 'present') as present_count
      FROM departments d
      LEFT JOIN students s ON d.id = s.department_id
      GROUP BY d.id
    `).all();

    res.json({
      totalStudents: totalStudents.count,
      presentToday: presentToday.count,
      deptStats
    });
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
