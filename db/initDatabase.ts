import * as SQLite from 'expo-sqlite';

export type Database = SQLite.SQLiteDatabase;

export type TransactionCategorySeed = {
  code: string;
  name: string;
  is_deduction: 0 | 1;
  amount: number | null;
  requires_description: 0 | 1;
};

type CountRow = { count: number };

const DEFAULT_CATEGORIES: TransactionCategorySeed[] = [
  { code: 'WEEKLY_ALLOWANCE', name: 'Weekly Allowance', is_deduction: 0, amount: 40, requires_description: 0 },
  { code: 'LUNCH_NOT_FINISHED', name: 'Lunch not finished', is_deduction: 1, amount: -1, requires_description: 0 },
  { code: 'PRAYER_SKIP', name: 'Prayer skipped', is_deduction: 1, amount: -1, requires_description: 0 },
  { code: 'PRAYER_DELAY', name: 'Prayer delayed', is_deduction: 1, amount: -0.5, requires_description: 0 },
  { code: 'MISC', name: 'Miscellaneous', is_deduction: 1, amount: null, requires_description: 1 },
  { code: 'TOYS', name: 'Toys', is_deduction: 1, amount: null, requires_description: 1 },
  { code: 'JUNK_FOOD', name: 'Junk food', is_deduction: 1, amount: null, requires_description: 1 },
  { code: 'PHONE_WATCHING', name: 'Phone watching (1/2 hr)', is_deduction: 1, amount: -5, requires_description: 0 },
  { code: 'BONUS', name: 'Bonus', is_deduction: 0, amount: null, requires_description: 1 },
];

export async function initDatabase(): Promise<Database> {
  const db = await SQLite.openDatabaseAsync('allowance.db');

  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS kids (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      weekly_allowance REAL DEFAULT 40
    );

    CREATE TABLE IF NOT EXISTS transaction_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      is_deduction INTEGER NOT NULL DEFAULT 0,
      amount REAL,
      requires_description INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kid_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (kid_id) REFERENCES kids(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES transaction_categories(id)
    );

    CREATE TABLE IF NOT EXISTS weekly_balances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kid_id INTEGER NOT NULL,
      week_start_date TEXT NOT NULL,
      starting_balance REAL NOT NULL,
      ending_balance REAL NOT NULL,
      FOREIGN KEY (kid_id) REFERENCES kids(id) ON DELETE CASCADE
    );
  `);

  const categoriesCountRow = await db.getFirstAsync<CountRow>('SELECT COUNT(*) as count FROM transaction_categories');
  if ((categoriesCountRow?.count ?? 0) === 0) {
    for (const c of DEFAULT_CATEGORIES) {
      await db.runAsync(
        `INSERT INTO transaction_categories (code, name, is_deduction, amount, requires_description)
         VALUES (?, ?, ?, ?, ?)`,
        [c.code, c.name, c.is_deduction, c.amount, c.requires_description]
      );
    }
  } else {
    await db.runAsync(
      `INSERT OR IGNORE INTO transaction_categories (code, name, is_deduction, amount, requires_description)
       VALUES ('PHONE_WATCHING', 'Phone watching (1/2 hr)', 1, -5, 0)`
    );
    await db.runAsync(`UPDATE transaction_categories SET requires_description = 1, amount = NULL WHERE code = 'TOYS'`);
    await db.runAsync(`UPDATE transaction_categories SET requires_description = 1, amount = NULL WHERE code = 'JUNK_FOOD'`);
  }

  const kidsCountRow = await db.getFirstAsync<CountRow>('SELECT COUNT(*) as count FROM kids');
  if ((kidsCountRow?.count ?? 0) === 0) {
    const DEFAULT_KIDS = [
      { name: 'Wajiha', weekly_allowance: 40 },
      { name: 'Ayman', weekly_allowance: 40 },
    ];
    for (const k of DEFAULT_KIDS) {
      await db.runAsync(
        'INSERT INTO kids (name, weekly_allowance) VALUES (?, ?)',
        [k.name, k.weekly_allowance]
      );
    }
  }

  return db;
}

