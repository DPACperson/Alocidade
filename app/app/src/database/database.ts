import * as SQLite from 'expo-sqlite';
import { Problem, Department, IntegrationLog, User } from '../types';

let db: SQLite.SQLiteDatabase;

export const getDb = (): SQLite.SQLiteDatabase => {
  if (!db) {
    db = SQLite.openDatabaseSync('alocidade.db');
  }
  return db;
};

export const initDatabase = async (): Promise<void> => {
  const database = getDb();

  await database.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS problems (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Reportado',
      photo TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      neighborhood TEXT DEFAULT '',
      priority TEXT DEFAULT 'Média',
      user_id TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      likes INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      email TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS integration_logs (
      id TEXT PRIMARY KEY,
      problem_id TEXT NOT NULL,
      problem_title TEXT NOT NULL,
      department_name TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status_from TEXT NOT NULL,
      status_to TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
};

// ─── PROBLEMS ────────────────────────────────────────────────────────────────

export const insertProblem = async (problem: Problem): Promise<void> => {
  const db = getDb();
  await db.runAsync(
    `INSERT INTO problems
      (id, title, description, category, status, photo, latitude, longitude,
       neighborhood, priority, user_id, created_at, likes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      problem.id,
      problem.title,
      problem.description,
      problem.category,
      problem.status,
      problem.photo ?? null,
      problem.latitude,
      problem.longitude,
      problem.neighborhood,
      problem.priority,
      problem.userId,
      problem.createdAt,
      problem.likes,
    ],
  );
};

export const getAllProblems = async (): Promise<Problem[]> => {
  const db = getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM problems ORDER BY created_at DESC');
  return rows.map(rowToProblem);
};

export const getProblemById = async (id: string): Promise<Problem | null> => {
  const db = getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM problems WHERE id = ?', [id]);
  return row ? rowToProblem(row) : null;
};

export const updateProblemStatus = async (
  id: string,
  status: Problem['status'],
): Promise<void> => {
  const db = getDb();
  await db.runAsync('UPDATE problems SET status = ? WHERE id = ?', [status, id]);
};

export const likeProblem = async (id: string): Promise<void> => {
  const db = getDb();
  await db.runAsync('UPDATE problems SET likes = likes + 1 WHERE id = ?', [id]);
};

export const deleteProblem = async (id: string): Promise<void> => {
  const db = getDb();
  await db.runAsync('DELETE FROM problems WHERE id = ?', [id]);
};

// ─── DEPARTMENTS ─────────────────────────────────────────────────────────────

export const insertDepartment = async (dept: Department): Promise<void> => {
  const db = getDb();
  await db.runAsync(
    `INSERT INTO departments (id, name, category, email, contact_name, phone, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [dept.id, dept.name, dept.category, dept.email, dept.contactName, dept.phone, dept.isActive ? 1 : 0],
  );
};

export const getAllDepartments = async (): Promise<Department[]> => {
  const db = getDb();
  const rows = await db.getAllAsync<any>('SELECT * FROM departments');
  return rows.map(rowToDepartment);
};

// ─── INTEGRATION LOGS ────────────────────────────────────────────────────────

export const insertLog = async (log: IntegrationLog): Promise<void> => {
  const db = getDb();
  await db.runAsync(
    `INSERT INTO integration_logs
      (id, problem_id, problem_title, department_name, event_type, status_from, status_to, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id,
      log.problemId,
      log.problemTitle,
      log.departmentName,
      log.eventType,
      log.statusFrom,
      log.statusTo,
      log.createdAt,
    ],
  );
};

export const getAllLogs = async (): Promise<IntegrationLog[]> => {
  const db = getDb();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM integration_logs ORDER BY created_at DESC',
  );
  return rows.map(rowToLog);
};

// ─── USERS ───────────────────────────────────────────────────────────────────

export const insertUser = async (user: User): Promise<void> => {
  const db = getDb();
  await db.runAsync(
    'INSERT OR IGNORE INTO users (id, name, email, created_at) VALUES (?, ?, ?, ?)',
    [user.id, user.name, user.email, user.createdAt],
  );
};

export const getUserById = async (id: string): Promise<User | null> => {
  const db = getDb();
  const row = await db.getFirstAsync<any>('SELECT * FROM users WHERE id = ?', [id]);
  return row ? { id: row.id, name: row.name, email: row.email, createdAt: row.created_at } : null;
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const rowToProblem = (row: any): Problem => ({
  id: row.id,
  title: row.title,
  description: row.description ?? '',
  category: row.category,
  status: row.status,
  photo: row.photo ?? undefined,
  latitude: row.latitude,
  longitude: row.longitude,
  neighborhood: row.neighborhood ?? '',
  priority: row.priority ?? 'Média',
  userId: row.user_id ?? '',
  createdAt: row.created_at,
  likes: row.likes ?? 0,
});

const rowToDepartment = (row: any): Department => ({
  id: row.id,
  name: row.name,
  category: row.category,
  email: row.email,
  contactName: row.contact_name,
  phone: row.phone,
  isActive: row.is_active === 1,
});

const rowToLog = (row: any): IntegrationLog => ({
  id: row.id,
  problemId: row.problem_id,
  problemTitle: row.problem_title,
  departmentName: row.department_name,
  eventType: row.event_type,
  statusFrom: row.status_from,
  statusTo: row.status_to,
  createdAt: row.created_at,
});
