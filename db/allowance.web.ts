/**
 * Web-only DB layer - uses localStorage for persistence.
 * expo-sqlite is not imported here to avoid WASM bundling errors.
 */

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

const STORAGE_KEY = 'allowance_pro_data';

const MOCK_KIDS: Kid[] = [
  { id: 1, name: 'Wajiha', weekly_allowance: 40 },
  { id: 2, name: 'Ayman', weekly_allowance: 40 },
];

const MOCK_CATEGORIES: TransactionCategory[] = [
  { id: 1, code: 'LUNCH_NOT_FINISHED', name: 'Lunch not finished', is_deduction: 1, amount: -1, requires_description: 0 },
  { id: 2, code: 'PRAYER_SKIP', name: 'Prayer skipped', is_deduction: 1, amount: -1, requires_description: 0 },
  { id: 3, code: 'PRAYER_DELAY', name: 'Prayer delayed', is_deduction: 1, amount: -0.5, requires_description: 0 },
  { id: 4, code: 'MISC', name: 'Miscellaneous', is_deduction: 1, amount: null, requires_description: 1 },
  { id: 5, code: 'TOYS', name: 'Toys', is_deduction: 1, amount: null, requires_description: 1 },
  { id: 6, code: 'JUNK_FOOD', name: 'Junk food', is_deduction: 1, amount: null, requires_description: 1 },
  { id: 7, code: 'PHONE_WATCHING', name: 'Phone watching (1/2 hr)', is_deduction: 1, amount: -5, requires_description: 0 },
];

type StoredData = {
  transactions: (Transaction & { category_name: string })[];
};

function getStoredTransactions(): (Transaction & { category_name: string })[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data: StoredData = JSON.parse(raw);
    return data.transactions ?? [];
  } catch {
    return [];
  }
}

function saveTransactions(tx: (Transaction & { category_name: string })[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ transactions: tx }));
  } catch {
    // ignore
  }
}

export async function getKids(): Promise<Kid[]> {
  return MOCK_KIDS;
}

export async function getTransactionCategories(): Promise<TransactionCategory[]> {
  return MOCK_CATEGORIES;
}

export async function getBalanceForKid(kidId: number): Promise<number> {
  const kid = MOCK_KIDS.find((k) => k.id === kidId);
  const startingBalance = kid?.weekly_allowance ?? 40;
  const webTransactions = getStoredTransactions();
  const sum = webTransactions
    .filter((t) => t.kid_id === kidId)
    .reduce((acc, t) => acc + t.amount, 0);
  return startingBalance + sum;
}

export async function getTransactionsForKid(kidId: number): Promise<(Transaction & { category_name: string })[]> {
  const webTransactions = getStoredTransactions();
  return webTransactions
    .filter((t) => t.kid_id === kidId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function insertTransaction(
  kidId: number,
  categoryId: number,
  amount: number,
  description: string | null
): Promise<void> {
  const cat = MOCK_CATEGORIES.find((c) => c.id === categoryId);
  const webTransactions = getStoredTransactions();
  const newTx: Transaction & { category_name: string } = {
    id: webTransactions.length + 1,
    kid_id: kidId,
    category_id: categoryId,
    amount,
    description,
    created_at: new Date().toISOString(),
    category_name: cat?.name ?? 'Unknown',
  };
  webTransactions.push(newTx);
  saveTransactions(webTransactions);
}

/** Export all transactions for a kid to CSV (Excel-compatible) */
export async function exportKidToCsv(kidId: number, kidName: string): Promise<string> {
  const webTransactions = getStoredTransactions()
    .filter((t) => t.kid_id === kidId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const headers = 'Date,Category,Amount (AED),Description';
  const rows = webTransactions.map((t) => {
    const date = new Date(t.created_at).toLocaleDateString();
    const amt = t.amount.toString();
    const desc = (t.description ?? '').replace(/"/g, '""');
    return `${date},${t.category_name},${amt},"${desc}"`;
  });
  return [headers, ...rows].join('\n');
}

/** Import transactions from CSV string. Returns count of imported rows. */
export async function importFromCsv(csv: string, kidId: number): Promise<number> {
  const webTransactions = getStoredTransactions();
  const lines = csv.trim().split('\n');
  if (lines.length < 2) return 0;
  const headers = lines[0].toLowerCase().split(',');
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const catIdx = headers.findIndex((h) => h.includes('category') || h.includes('type'));
  const amtIdx = headers.findIndex((h) => h.includes('amount'));
  const descIdx = headers.findIndex((h) => h.includes('description') || h.includes('desc'));
  if (dateIdx < 0 || amtIdx < 0) return 0;
  let count = 0;
  for (let i = 1; i < lines.length; i++) {
    const parts = parseCsvLine(lines[i]);
    const amount = parseFloat(parts[amtIdx] ?? '0');
    const categoryName = parts[catIdx] ?? 'Imported';
    const description = descIdx >= 0 ? (parts[descIdx] ?? null) : null;
    const dateStr = parts[dateIdx] ?? new Date().toISOString();
    const cat = MOCK_CATEGORIES.find((c) => c.name === categoryName) ?? MOCK_CATEGORIES[3];
    const newTx: Transaction & { category_name: string } = {
      id: webTransactions.length + count + 1,
      kid_id: kidId,
      category_id: cat.id,
      amount,
      description,
      created_at: new Date(dateStr).toISOString(),
      category_name: categoryName,
    };
    webTransactions.push(newTx);
    count++;
  }
  saveTransactions(webTransactions);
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
