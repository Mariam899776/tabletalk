import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { SCHEMA } from './schema.js';

const here = path.dirname(fileURLToPath(import.meta.url));

// DATA_DIR lets you put the database somewhere else (useful for tests).
const dataDir = process.env.DATA_DIR || path.join(here, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const dbFile = path.join(dataDir, 'tabletalk.db');

export const db = new Database(dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create the tables on first run. Every statement uses IF NOT EXISTS,
// so this is safe to run on every start.
db.exec(SCHEMA);
