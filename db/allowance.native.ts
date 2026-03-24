import * as SQLite from 'expo-sqlite';

import { initDatabase } from './initDatabase';

let dbInstance: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await initDatabase();
  }
  return dbInstance;
}

export type Kid = {
  id: number;
  name: string;
  weekly_allowance: number;
};

export type TransactionCategory = {
  id: number;
  code: string;
  name: string;
  is_deduction: number;
  amount: number | null;
  requires_description: number;
};

export type Transaction = {
  id: number;
  kid_id: number;
  category_id: number;
  amount: number;
  description: string | null;
  created_at: string;
  category_name?: string;
};

function getWeekStartDate(): string {
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  return monday.toISOString().slice(0, 10);
}

export async function getKids(): Promise<Kid[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Kid>('SELECT id, name, weekly_allowance FROM kids ORDER BY id');
  return rows;
}

export async function getTransactionCategories(): Promise<TransactionCategory[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TransactionCategory>(
    'SELECT id, code, name, is_deduction, amount, requires_description FROM transaction_categories ORDER BY id'
  );
  return rows;
}

export async function getBalanceForKid(kidId: number): Promise<number> {
  const db = await getDb();
  const weekStart = getWeekStartDate();

  const kidRow = await db.getFirstAsync<Kid>('SELECT id, name, weekly_allowance FROM kids WHERE id = ?', [kidId]);
  if (!kidRow) return 0;

  const weeklyRow = await db.getFirstAsync<{ starting_balance: number }>(
    'SELECT starting_balance FROM weekly_balances WHERE kid_id = ? AND week_start_date = ?',
    [kidId, weekStart]
  );

  const startingBalance = weeklyRow?.starting_balance ?? kidRow.weekly_allowance;

  const sumRow = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
     WHERE kid_id = ? AND date(created_at) >= ?`,
    [kidId, weekStart]
  );

  const transactionSum = sumRow?.total ?? 0;
  return startingBalance + transactionSum;
}

export async function getTransactionsForKid(kidId: number): Promise<(Transaction & { category_name: string })[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Transaction & { category_name: string }>(
    `SELECT t.id, t.kid_id, t.category_id, t.amount, t.description, t.created_at, c.name as category_name
     FROM transactions t
     JOIN transaction_categories c ON t.category_id = c.id
     WHERE t.kid_id = ?
     ORDER BY t.created_at DESC`,
    [kidId]
  );
  return rows;
}

export async function insertTransaction(
  kidId: number,
  categoryId: number,
  amount: number,
  description: string | null
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();

  await db.runAsync(
    'INSERT INTO transactions (kid_id, category_id, amount, description, created_at) VALUES (?, ?, ?, ?, ?)',
    [kidId, categoryId, amount, description, now]
  );
}

/** Export all transactions for a kid to CSV (Excel-compatible) */
export async function exportKidToCsv(kidId: number, _kidName: string): Promise<string> {
  const rows = await getTransactionsForKid(kidId);
  const headers = 'Date,Category,Amount (AED),Description';
  const lines = rows.map((t) => {
    const date = new Date(t.created_at).toLocaleDateString();
    const desc = (t.description ?? '').replace(/"/g, '""');
    return `${date},${t.category_name},${t.amount},"${desc}"`;
  });
  return [headers, ...lines].join('\n');
}

/** Import transactions from CSV. On native, inserts into SQLite. Returns count. */
export async function importFromCsv(csv: string, kidId: number): Promise<number> {
  const db = await getDb();
  const lines = csv.trim().split('\n');
  if (lines.length < 2) return 0;
  const headers = lines[0].toLowerCase().split(',');
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const catIdx = headers.findIndex((h) => h.includes('category') || h.includes('type'));
  const amtIdx = headers.findIndex((h) => h.includes('amount'));
  const descIdx = headers.findIndex((h) => h.includes('description') || h.includes('desc'));
  if (dateIdx < 0 || amtIdx < 0) return 0;
  const categories = await getTransactionCategories();
  let count = 0;
  for (let i = 1; i < lines.length; i++) {
    const parts = parseCsvLine(lines[i]);
    const amount = parseFloat(parts[amtIdx] ?? '0');
    const categoryName = parts[catIdx] ?? 'Miscellaneous';
    const description = descIdx >= 0 ? (parts[descIdx] ?? null) : null;
    const dateStr = parts[dateIdx] ?? new Date().toISOString();
    const cat = categories.find((c) => c.name === categoryName) ?? categories.find((c) => c.code === 'MISC');
    if (!cat) continue;
    await db.runAsync(
      'INSERT INTO transactions (kid_id, category_id, amount, description, created_at) VALUES (?, ?, ?, ?, ?)',
      [kidId, cat.id, amount, description, new Date(dateStr).toISOString()]
    );
    count++;
  }
  return count;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if ((c === ',' && !inQuotes) || c === '\r') {
      result.push(current.trim());
      current = '';
    } else if (c !== '\n') current += c;
  }
  result.push(current.trim());
  return result;
}
