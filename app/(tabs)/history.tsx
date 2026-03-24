import { useEffect } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Transaction } from '@/db/allowance';
import { useAllowanceStore } from '@/store/useAllowanceStore';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function TransactionRow({ item }: { item: Transaction & { category_name: string } }) {
  const isDeduction = item.amount < 0;
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowType}>{item.category_name}</Text>
        {item.description ? (
          <Text style={styles.rowDesc}>{item.description}</Text>
        ) : null}
        <Text style={styles.rowDate}>{formatDate(item.created_at)}</Text>
      </View>
      <Text style={[styles.rowAmount, isDeduction ? styles.amountNegative : styles.amountPositive]}>
        {item.amount > 0 ? '+' : ''}{item.amount.toFixed(1)} AED
      </Text>
    </View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { transactions, loadTransactions, selectedKidId, selectedKid, exportToCsv, importFromCsvFile } =
    useAllowanceStore();

  useEffect(() => {
    if (selectedKidId) loadTransactions();
  }, [selectedKidId, loadTransactions]);

  const handleExport = async () => {
    const csv = await exportToCsv();
    if (!csv || !selectedKid) return;
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `allowance_${selectedKid.name.replace(/\s/g, '_')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const { Share } = await import('react-native');
      Share.share({ message: csv, title: `${selectedKid.name} allowance` });
    }
  };

  const handleImport = () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.csv';
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const text = await file.text();
        const count = await importFromCsvFile(text);
        Alert.alert('Import complete', `Imported ${count} transactions.`);
      };
      input.click();
    } else {
      import('expo-document-picker').then(({ getDocumentAsync }) => {
        getDocumentAsync({ type: 'text/csv', copyToCacheDirectory: true }).then(async (result) => {
          if (result.canceled) return;
          const { readAsStringAsync } = await import('expo-file-system');
          const text = await readAsStringAsync(result.assets[0].uri);
          const count = await importFromCsvFile(text);
          Alert.alert('Import complete', `Imported ${count} transactions.`);
        });
      });
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>History</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleExport} activeOpacity={0.8}>
            <Text style={styles.actionText}>Export CSV</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleImport} activeOpacity={0.8}>
            <Text style={styles.actionText}>Import</Text>
          </TouchableOpacity>
        </View>
      </View>
      {transactions.length === 0 ? (
        <Text style={styles.empty}>No transactions yet.</Text>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <TransactionRow item={item as Transaction & { category_name: string }} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#0a7ea4',
    borderRadius: 8,
  },
  actionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  empty: {
    fontSize: 16,
    color: '#666',
  },
  list: {
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  rowLeft: {
    flex: 1,
  },
  rowType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  rowDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  rowDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  rowAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  amountNegative: {
    color: '#dc2626',
  },
  amountPositive: {
    color: '#16a34a',
  },
});
