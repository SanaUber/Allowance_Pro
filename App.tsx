import '@expo/metro-runtime';

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { App as RouterApp } from 'expo-router/build/qualified-entry';

import { initDatabase } from '@/db/initDatabase';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    initDatabase()
      .then(() => {
        if (!cancelled) setDbReady(true);
      })
      .catch(() => {
        // For now we only show "DB Ready" on success (per requirement).
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <RouterApp />
      {dbReady ? (
        <View pointerEvents="none" style={styles.readyBadge}>
          <Text style={styles.readyText}>DB Ready</Text>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  readyBadge: {
    position: 'absolute',
    left: 16,
    bottom: 16,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  readyText: {
    color: '#fff',
    fontWeight: '600',
  },
});

