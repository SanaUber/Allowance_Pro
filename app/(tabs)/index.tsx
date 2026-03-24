import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAllowanceStore } from '@/store/useAllowanceStore';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const selectedKid = useAllowanceStore((s) => s.selectedKid);
  const currentBalance = useAllowanceStore((s) => s.currentBalance);
  const setSelectedKidId = useAllowanceStore((s) => s.setSelectedKidId);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <TouchableOpacity
        style={[styles.switchBtn, { top: insets.top + 8 }]}
        onPress={() => setSelectedKidId(null)}>
        <Text style={styles.switchText}>Switch kid</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Allowance Pro</Text>

      <View style={styles.balanceSection}>
        <Text style={styles.balanceLabel}>{selectedKid?.name ?? 'Balance'}'s Balance</Text>
        <Text style={styles.balance}>{currentBalance.toFixed(1)} AED</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/modal')}
        activeOpacity={0.8}>
        <Text style={styles.buttonText}>+ Add Expense / Deduction</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  switchBtn: {
    position: 'absolute',
    right: 24,
    padding: 8,
  },
  switchText: {
    fontSize: 14,
    color: '#0a7ea4',
    fontWeight: '500',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111',
    marginBottom: 48,
  },
  balanceSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  balance: {
    fontSize: 42,
    fontWeight: '700',
    color: '#16a34a',
  },
  button: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
