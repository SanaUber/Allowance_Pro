import { create } from 'zustand';

import type { Kid, Transaction } from '@/db/allowance';
import {
  exportKidToCsv,
  getBalanceForKid,
  getKids,
  getTransactionsForKid,
  importFromCsv,
  insertTransaction,
} from '@/db/allowance';

type AllowanceState = {
  selectedKidId: number | null;
  selectedKid: Kid | null;
  currentBalance: number;
  kids: Kid[];
  transactions: Transaction[];
  isLoading: boolean;
  error: string | null;
};

type AllowanceActions = {
  setSelectedKidId: (id: number | null) => void;
  loadKids: () => Promise<void>;
  loadBalance: () => Promise<void>;
  loadTransactions: () => Promise<void>;
  addTransaction: (categoryId: number, amount: number, description: string | null) => Promise<void>;
  refreshAll: () => Promise<void>;
  exportToCsv: () => Promise<string>;
  importFromCsvFile: (csv: string) => Promise<number>;
};

export const useAllowanceStore = create<AllowanceState & AllowanceActions>((set, get) => ({
  selectedKidId: null,
  selectedKid: null,
  currentBalance: 0,
  kids: [],
  transactions: [],
  isLoading: false,
  error: null,

  setSelectedKidId: (id) => {
    const kids = get().kids;
    const selectedKid = id ? kids.find((k) => k.id === id) ?? null : null;
    set({ selectedKidId: id, selectedKid });
    if (id) {
      get().refreshAll();
    }
  },

  loadKids: async () => {
    set({ isLoading: true, error: null });
    try {
      const kids = await getKids();
      set({ kids, error: null });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Failed to load' });
    } finally {
      set({ isLoading: false });
    }
  },

  loadBalance: async () => {
    const { selectedKidId } = get();
    if (!selectedKidId) return;
    const currentBalance = await getBalanceForKid(selectedKidId);
    set({ currentBalance });
  },

  loadTransactions: async () => {
    const { selectedKidId } = get();
    if (!selectedKidId) return;
    const transactions = await getTransactionsForKid(selectedKidId);
    set({ transactions });
  },

  addTransaction: async (categoryId, amount, description) => {
    const { selectedKidId } = get();
    if (!selectedKidId) return;
    await insertTransaction(selectedKidId, categoryId, amount, description);
    await get().refreshAll();
  },

  refreshAll: async () => {
    await Promise.all([get().loadBalance(), get().loadTransactions()]);
  },

  exportToCsv: async () => {
    const { selectedKidId, selectedKid } = get();
    if (!selectedKidId || !selectedKid) return '';
    return exportKidToCsv(selectedKidId, selectedKid.name);
  },

  importFromCsvFile: async (csv: string) => {
    const { selectedKidId } = get();
    if (!selectedKidId) return 0;
    const count = await importFromCsv(csv, selectedKidId);
    await get().refreshAll();
    return count;
  },
}));
