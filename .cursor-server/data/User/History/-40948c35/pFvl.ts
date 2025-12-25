import Database from 'better-sqlite3';
import path from 'path';
import { logger } from '../utils/logger';

const dbPath = process.env.DATABASE_PATH || './data/db/streams.db';
let db: Database.Database;

export const initDatabase = async (): Promise<void> => {
  try {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Create streams table
    db.exec(`
      CREATE TABLE IF NOT EXISTS streams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        streamKey TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        enabled INTEGER DEFAULT 1,
        inputType TEXT NOT NULL CHECK(inputType IN ('rtmp', 'srt')),
        outputTypes TEXT NOT NULL DEFAULT '[]',
        template TEXT NOT NULL DEFAULT 'passthrough',
        autoRestart INTEGER DEFAULT 1,
        srtPassphrase TEXT,
        status TEXT DEFAULT 'IDLE' CHECK(status IN ('IDLE', 'WAITING_INPUT', 'RUNNING', 'ERROR', 'RESTARTING', 'STOPPED')),
        pid INTEGER,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create logs table
    db.exec(`
      CREATE TABLE IF NOT EXISTS stream_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        streamId INTEGER NOT NULL,
        level TEXT NOT NULL,
        message TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (streamId) REFERENCES streams(id) ON DELETE CASCADE
      )
    `);

    // Create index for faster lookups
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_streams_streamKey ON streams(streamKey);
      CREATE INDEX IF NOT EXISTS idx_streams_status ON streams(status);
      CREATE INDEX IF NOT EXISTS idx_logs_streamId ON stream_logs(streamId);
    `);

    logger.info('Database initialized successfully');
  } catch (error) {
    logger.error('Database initialization failed:', error);
    throw error;
  }
};

export const getDatabase = (): Database.Database => {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
};

