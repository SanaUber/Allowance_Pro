import { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAllowanceStore } from '@/store/useAllowanceStore';

export function SelectKidScreen() {
  const insets = useSafeAreaInsets();
  const { kids, isLoading, error, loadKids, setSelectedKidId } = useAllowanceStore();

  useEffect(() => {
    loadKids();
  }, [loadKids]);

  const handleSelect = (id: number) => {
    setSelectedKidId(id);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 48 }]}>
      <Text style={styles.title}>Allowance Pro</Text>
      <Text style={styles.subtitle}>Select who you are</Text>

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}
      {isLoading ? (
        <Text style={styles.loading}>Loading...</Text>
      ) : (
        <View style={styles.buttons}>
          {kids.length > 0 ? (
            kids.map((kid) => (
              <TouchableOpacity
                key={kid.id}
                style={styles.button}
                onPress={() => handleSelect(kid.id)}
                activeOpacity={0.8}>
                <Text style={styles.buttonText}>{kid.name}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <TouchableOpacity style={styles.button} onPress={loadKids} activeOpacity={0.8}>
              <Text style={styles.buttonText}>Retry</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 48,
  },
  loading: {
    fontSize: 16,
    color: '#666',
  },
  error: {
    fontSize: 14,
    color: '#dc2626',
    marginBottom: 16,
    textAlign: 'center',
  },
  buttons: {
    gap: 16,
    width: '100%',
    maxWidth: 280,
  },
  button: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
