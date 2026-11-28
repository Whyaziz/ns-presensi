import { randomBytes, randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";

// Imported only by server handlers. Never pass the connection URL to the browser.
let connection;
const fields = 'id, name, phone, email, address, notes, code, checked_at AS "checkedAt"';

function fail(message, status) {
  return Object.assign(new Error(message), { status });
}

async function connect() {
  let query;
  if (process.env.DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    query = (statement, values = []) => sql.query(statement, values);
  } else {
    if (process.env.VERCEL || process.env.NODE_ENV === "production") {
      throw fail("Database belum terhubung. Atur DATABASE_URL di server.", 503);
    }
    const { DatabaseSync } = await import("node:sqlite");
    const filename = process.env.NGOPI_SQLITE_PATH || path.join(process.cwd(), ".data", "presensi.sqlite");
    await mkdir(path.dirname(filename), { recursive: true });
    const db = new DatabaseSync(filename);
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("PRAGMA journal_mode = WAL");
    query = (statement, values = []) => {
      const bindings = Object.fromEntries(values.map((value, index) => ["$" + (index + 1), value]));
      return db.prepare(statement).all(bindings);
    };
  }
  await query(`CREATE TABLE IF NOT EXISTS seminar_participants (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    checked_at TEXT,
    created_at TEXT NOT NULL
  )`);
  for (const column of ["phone", "email", "address", "notes"]) {
    if (process.env.DATABASE_URL) {
      await query(`ALTER TABLE seminar_participants ADD COLUMN IF NOT EXISTS ${column} TEXT NOT NULL DEFAULT ''`);
    } else {
      const columns = await query("PRAGMA table_info(seminar_participants)");
      if (!columns.some(field => field.name === column)) {
        await query(`ALTER TABLE seminar_participants ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
      }
    }
  }
  return query;
}

function database() {
  if (!connection) {
    connection = connect().catch((error) => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
}

function cleanName(value) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 120) {
    throw fail("Isi nama peserta dengan 1 sampai 120 karakter.", 400);
  }
  return value.trim();
}

function requireRow(row) {
  if (!row) throw fail("Peserta tidak ditemukan.", 404);
  return row;
}

export async function listParticipants() {
  const query = await database();
  return query(`SELECT ${fields} FROM seminar_participants ORDER BY created_at DESC, id`);
}

function contactValues(input) {
  return ["phone", "email", "address", "notes"].map(key => {
    const value = input?.[key];
    if (value === undefined) return null;
    if (typeof value !== "string" || value.length > 1000) throw fail("Data peserta tidak valid.", 400);
    return value.trim();
  });
}

export async function createParticipant(input) {
  const normalized = cleanName(typeof input === 'string' ? input : input?.name);
  const query = await database();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomBytes(4).toString("hex").toUpperCase();
    const [row] = await query(
      `INSERT INTO seminar_participants (id, name, code, created_at, phone, email, address, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (code) DO NOTHING RETURNING ${fields}`,
      [randomUUID(), normalized, code, new Date().toISOString(), ...contactValues(input).map(v => v ?? '')]
    );
    if (row) return row;
  }
  throw fail("Kode peserta belum berhasil dibuat. Coba lagi.", 503);
}

export async function updateParticipant(id, input) {
  const normalized = cleanName(typeof input === 'string' ? input : input?.name);
  const query = await database();
  const [row] = await query(
    `UPDATE seminar_participants SET name = $1, phone = COALESCE($3,phone), email = COALESCE($4,email), address = COALESCE($5,address), notes = COALESCE($6,notes) WHERE id = $2 RETURNING ${fields}`,
    [normalized, id, ...contactValues(input)]
  );
  return requireRow(row);
}

export async function deleteParticipant(id) {
  const query = await database();
  const [row] = await query(
    `DELETE FROM seminar_participants WHERE id = $1 RETURNING ${fields}`, [id]
  );
  return requireRow(row);
}

export async function checkIn(code) {
  if (typeof code !== "string" || !code.trim() || code.length > 64) {
    throw fail("Masukkan kode peserta yang tertera di bawah QR.", 400);
  }
  const normalized = code.trim().toUpperCase();
  const query = await database();
  const [first] = await query(
    `UPDATE seminar_participants SET checked_at = $1
     WHERE code = $2 AND checked_at IS NULL RETURNING ${fields}`,
    [new Date().toISOString(), normalized]
  );
  if (first) return { participant: first, already: false };
  const [previous] = await query(
    `SELECT ${fields} FROM seminar_participants WHERE code = $1`, [normalized]
  );
  if (!previous) throw fail("Kode peserta tidak ditemukan. Periksa kode pada tiket Anda atau hubungi panitia.", 404);
  return { participant: previous, already: true };
}
