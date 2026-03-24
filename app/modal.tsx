import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getTransactionCategories } from '@/db/allowance';
import type { TransactionCategory } from '@/db/allowance';
import { useAllowanceStore } from '@/store/useAllowanceStore';

const CUSTOM_AMOUNT_CODES = ['MISC', 'TOYS', 'JUNK_FOOD'];
const PHONE_WATCHING_CODE = 'PHONE_WATCHING';

export default function AddExpenseModal() {
  const insets = useSafeAreaInsets();
  const addTransaction = useAllowanceStore((s) => s.addTransaction);
  const [categories, setCategories] = useState<TransactionCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<TransactionCategory | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [cleanedHouse, setCleanedHouse] = useState<boolean | null>(null);

  useEffect(() => {
    getTransactionCategories().then(setCategories);
  }, []);

  const handleSave = async () => {
    if (!selectedCategory) return;

    const isCustomAmount = CUSTOM_AMOUNT_CODES.includes(selectedCategory.code);
    const isPhoneWatching = selectedCategory.code === PHONE_WATCHING_CODE;
    let amount: number;
    let description: string | null = null;

    if (isCustomAmount) {
      const parsed = parseFloat(customAmount);
      if (isNaN(parsed) || parsed <= 0) {
        Alert.alert('Invalid amount', 'Please enter a valid deduction amount.');
        return;
      }
      amount = -Math.abs(parsed);
      description = customDescription.trim() || null;
    } else if (isPhoneWatching) {
      if (cleanedHouse === null) {
        Alert.alert('Required', 'Did they clean any part of the house?');
        return;
      }
      amount = cleanedHouse ? 0 : -5;
      description = cleanedHouse ? 'Cleaned house – free watch' : null;
    } else {
      amount = selectedCategory.amount ?? 0;
      if (amount === 0) {
        Alert.alert('Invalid category', 'This category has no amount set.');
        return;
      }
    }

    await addTransaction(selectedCategory.id, amount, description);
    router.back();
  };

  const handleSelectCategory = (cat: TransactionCategory) => {
    setSelectedCategory(cat);
    setCustomAmount('');
    setCustomDescription('');
    setCleanedHouse(null);
  };

  const isCustomAmount = selectedCategory && CUSTOM_AMOUNT_CODES.includes(selectedCategory.code);
  const isPhoneWatching = selectedCategory?.code === PHONE_WATCHING_CODE;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Add Expense / Deduction</Text>
        <Text style={styles.label}>Category</Text>
        <View style={styles.categories}>
          {categories
            .filter((c) => c.is_deduction === 1)
            .map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryBtn, selectedCategory?.id === cat.id && styles.categoryBtnSelected]}
                onPress={() => handleSelectCategory(cat)}
                activeOpacity={0.8}>
                <Text style={[styles.categoryText, selectedCategory?.id === cat.id && styles.categoryTextSelected]}>
                  {cat.name}
                  {cat.amount != null ? ` (${cat.amount} AED)` : ''}
                </Text>
              </TouchableOpacity>
            ))}
        </View>

        {isCustomAmount && (
          <>
            <Text style={styles.label}>Kya khareeda hai?</Text>
            <TextInput
              style={styles.input}
              placeholder="Description"
              placeholderTextColor="#999"
              value={customDescription}
              onChangeText={setCustomDescription}
              autoCapitalize="none"
            />
            <Text style={styles.label}>Amount (AED)</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              placeholderTextColor="#999"
              keyboardType="decimal-pad"
              value={customAmount}
              onChangeText={setCustomAmount}
            />
          </>
        )}

        <TouchableOpacity
          style={[
            styles.saveBtn,
            (!selectedCategory || (isPhoneWatching && cleanedHouse === null)) && styles.saveBtnDisabled,
          ]}
          onPress={handleSave}
          disabled={!selectedCategory || (isPhoneWatching && cleanedHouse === null)}
          activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 48,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  categories: {
    gap: 10,
  },
  categoryBtn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryBtnSelected: {
    backgroundColor: '#e0f2fe',
    borderColor: '#0a7ea4',
  },
  categoryText: {
    fontSize: 16,
    color: '#333',
  },
  categoryTextSelected: {
    color: '#0a7ea4',
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111',
  },
  radioRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  radioBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  radioBtnSelected: {
    backgroundColor: '#e0f2fe',
    borderColor: '#0a7ea4',
  },
  radioText: {
    fontSize: 15,
    color: '#333',
  },
  radioTextSelected: {
    color: '#0a7ea4',
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
