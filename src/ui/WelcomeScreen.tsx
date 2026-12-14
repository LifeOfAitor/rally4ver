import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Panel, PrimaryButton } from './kit';
import { colors, font, size, space, themed } from './theme';

/** What the co-driver would call, one note per line. The second one shows how a tight bend looks. */
const SAMPLE = [
  { call: 'IZQ 3', then: '100' },
  { call: 'DER 2 CIERRA', then: '50', tight: true },
  { call: 'IZQ 5 LARGA', then: 'META' },
];

/** First-launch screen: the product in one panel. */
export function WelcomeScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + space.l, paddingBottom: insets.bottom + space.m }]}>
      <View style={styles.center}>
        <Text style={styles.name}>Rally4ver</Text>
        <Panel style={styles.notes}>
          {SAMPLE.map((n) => (
            <View key={n.call} style={styles.line}>
              <Text style={[styles.call, n.tight && styles.tight]}>{n.call}</Text>
              <Text style={styles.then}>{n.then}</Text>
            </View>
          ))}
        </Panel>
        <Text style={styles.text}>
          Elige la carretera que te gusta y te canto las curvas como un copiloto de rally.
        </Text>
      </View>
      <PrimaryButton title="Empezar" onPress={onDone} />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.m },
    center: { flex: 1, justifyContent: 'center', gap: space.l, paddingHorizontal: space.s },
    name: { ...font.monoStrong, fontSize: size.xl, color: colors.accent, textAlign: 'center' },
    notes: { gap: space.m, padding: space.l },
    line: { flexDirection: 'row', justifyContent: 'space-between' },
    call: { ...font.monoStrong, fontSize: size.l, color: colors.text },
    tight: { color: colors.danger },
    then: { ...font.mono, fontSize: size.l, color: colors.muted },
    text: { ...font.regular, fontSize: size.m, lineHeight: 24, color: colors.muted, textAlign: 'center' },
  }),
);
