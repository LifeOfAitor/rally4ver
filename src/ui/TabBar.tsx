import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, font, size, space, themed } from './theme';

export type Tab = 'tramos' | 'tiempos' | 'ajustes';

const TABS: { key: Tab; label: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'tramos', label: 'Tramos', icon: 'flag-outline' },
  { key: 'tiempos', label: 'Tiempos', icon: 'stats-chart-outline' },
  { key: 'ajustes', label: 'Ajustes', icon: 'options-outline' },
];

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {TABS.map((t) => {
        const on = t.key === tab;
        const color = on ? colors.accent : colors.muted;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Ionicons name={t.icon} size={20} color={color} />
            <Text style={[styles.label, on && font.strong, { color }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      backgroundColor: colors.bg,
      borderTopWidth: 1,
      borderColor: colors.border,
    },
    item: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: space.half },
    label: { ...font.regular, fontSize: size.xs },
  }),
);
