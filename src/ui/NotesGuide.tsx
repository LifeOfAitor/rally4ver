import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sayTokens, silence } from '../audio/voice';
import { GUIDE_ROWS } from '../core/guide';
import { settingsStore } from '../data/settings';
import { Header, IconButton, Panel, PrimaryButton, sheetStyles } from './kit';
import { colors, font, radius, size, space, themed } from './theme';

/** The notes legend with a "listen" button per row. */
export function GuideContent() {
  const rate = settingsStore.use((s) => s.voiceRate);
  return (
    <View style={styles.content}>
      <Text style={styles.intro}>
        Las curvas se cantan con una escala del <Text style={styles.bold}>1</Text> (la más cerrada) al{' '}
        <Text style={styles.bold}>6</Text> (casi recta). En pantalla, las muy cerradas salen en rojo. Toca{' '}
        <Ionicons name="volume-high-outline" size={14} color={colors.text} /> para oír cómo suena cada una.
      </Text>
      <View style={styles.scale}>
        {[1, 2, 3, 4, 5, 6].map((g) => (
          <View key={g} style={[styles.scaleStep, g <= 2 && styles.scaleTight]}>
            <Text style={[styles.scaleText, g <= 2 && styles.scaleTextTight]}>{g}</Text>
          </View>
        ))}
      </View>
      <View style={styles.scaleLegend}>
        <Text style={styles.scaleLegendText}>más cerrada</Text>
        <Text style={styles.scaleLegendText}>más abierta</Text>
      </View>
      {GUIDE_ROWS.map((r) => (
        <Panel key={r.label} style={styles.row}>
          <View style={[styles.note, r.tight && styles.noteTight]}>
            <Text style={[styles.noteText, r.tight && styles.noteTextTight]} numberOfLines={1} adjustsFontSizeToFit>
              {r.label}
            </Text>
          </View>
          <Text style={styles.meaning}>{r.meaning}</Text>
          <IconButton
            icon="volume-high-outline"
            label={`Escuchar: ${r.meaning}`}
            onPress={() => {
              silence();
              void sayTokens(r.say, rate);
            }}
          />
        </Panel>
      ))}
    </View>
  );
}

/** Full screen, shown once after the welcome. */
export function GuideScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.m }]}>
      <Header title="Cómo leer las notas" />
      <ScrollView contentContainerStyle={{ paddingVertical: space.m }}>
        <GuideContent />
      </ScrollView>
      <PrimaryButton title="Empezar" onPress={onDone} style={{ marginHorizontal: space.m }} />
    </View>
  );
}

/** Same legend as a sheet, opened from Ajustes. */
export function GuideSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheetStyles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={sheetStyles.sheet}>
          <ScrollView contentContainerStyle={{ gap: space.m, paddingBottom: space.m }}>
            <Header title="Cómo leer las notas" />
            <GuideContent />
          </ScrollView>
          <PrimaryButton title="Listo" onPress={onClose} style={{ marginHorizontal: space.m }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { gap: space.s, paddingHorizontal: space.m },
    intro: { ...font.regular, color: colors.muted, fontSize: size.m, lineHeight: 24 },
    bold: { ...font.monoStrong, color: colors.text },
    scale: { flexDirection: 'row', gap: space.s, marginTop: space.s },
    scaleStep: {
      flex: 1,
      height: 40,
      borderRadius: radius.s,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scaleTight: { backgroundColor: colors.danger, borderColor: colors.danger },
    scaleText: { ...font.monoStrong, color: colors.text, fontSize: size.m },
    scaleTextTight: { color: colors.onDanger },
    scaleLegend: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.s },
    scaleLegendText: { ...font.regular, color: colors.muted, fontSize: size.xs },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.s },
    note: {
      width: 128,
      padding: space.s,
      borderRadius: radius.s,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
    },
    noteTight: { backgroundColor: colors.danger, borderColor: colors.danger },
    noteText: { ...font.monoStrong, color: colors.text, fontSize: size.s },
    noteTextTight: { color: colors.onDanger },
    meaning: { ...font.regular, flex: 1, color: colors.text, fontSize: size.s, lineHeight: 20 },
  }),
);
