import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VOICES, type VoiceId } from '../audio/clips';
import { previewVoice } from '../audio/voice';
import { LEAD_OPTIONS, RATE_OPTIONS, settingsStore, updateSettings } from '../data/settings';
import { Header, Panel, PrimaryButton, SecondaryButton, sheetStyles } from './kit';
import { GuideSheet } from './NotesGuide';
import { colors, font, radius, size, space, themed, type ThemeMode, TOUCH } from './theme';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'dark', label: 'Oscuro' },
  { value: 'light', label: 'Claro' },
  { value: 'system', label: 'Sistema' },
];

const RATE_LABEL = ['Normal', 'Rápida', 'Muy rápida'];

/** Settings list, used both as the Ajustes tab and as a sheet on the drive screen. */
export function SettingsContent() {
  const s = settingsStore.use((x) => x);
  const [guideOpen, setGuideOpen] = useState(false);
  return (
    <View style={styles.content}>
      <SecondaryButton title="Cómo leer las notas" icon="help-circle-outline" onPress={() => setGuideOpen(true)} />
      <GuideSheet visible={guideOpen} onClose={() => setGuideOpen(false)} />

      <Panel style={styles.block}>
        <Text style={styles.rowLabel}>Tema</Text>
        <Segmented options={THEME_OPTIONS} value={s.theme} onChange={(v) => updateSettings({ theme: v })} />
      </Panel>

      <Panel style={styles.row}>
        <Text style={styles.rowLabel}>Voz del copiloto</Text>
        <Toggle value={s.voiceEnabled} onChange={(v) => updateSettings({ voiceEnabled: v })} />
      </Panel>

      <Panel style={styles.block}>
        <Text style={styles.rowLabel}>Antelación de las notas</Text>
        <Segmented
          options={LEAD_OPTIONS.map((n) => ({ value: n, label: `${n} s` }))}
          value={s.leadSeconds}
          onChange={(v) => updateSettings({ leadSeconds: v })}
        />
        <Text style={styles.help}>Cuántos segundos antes de cada curva te la canta, según tu velocidad.</Text>
      </Panel>

      <Panel style={styles.block}>
        <Text style={styles.rowLabel}>Voz</Text>
        <Segmented
          options={(Object.keys(VOICES) as VoiceId[]).map((id) => ({ value: id, label: VOICES[id].label }))}
          value={s.voiceId}
          onChange={(v) => {
            updateSettings({ voiceId: v });
            previewVoice(s.voiceRate); // hear it straight away
          }}
        />
        <Text style={styles.rowLabel}>Velocidad de la voz</Text>
        <Segmented
          options={RATE_OPTIONS.map((r, i) => ({ value: r, label: RATE_LABEL[i] }))}
          value={s.voiceRate}
          onChange={(v) => updateSettings({ voiceRate: v })}
        />
        <SecondaryButton title="Probar voz" icon="volume-high-outline" onPress={() => previewVoice(s.voiceRate)} />
      </Panel>

      <Panel style={styles.block}>
        <View style={styles.rowInline}>
          <Text style={styles.rowLabel}>Cronómetro en vivo</Text>
          <Toggle value={s.liveDelta} onChange={(v) => updateSettings({ liveDelta: v })} />
        </View>
        <Text style={styles.help}>
          Muestra mientras conduces si vas por delante o por detrás de tu mejor tiempo. En carretera abierta no hay
          rally: respeta los límites y el tráfico. Bajo tu responsabilidad.
        </Text>
      </Panel>

      <Text style={styles.credits}>
        Voces generadas con Piper: davefx (CC0) y SHARVARD (CC BY 3.0, Universidad de Edimburgo). Mapas © OpenStreetMap
        · OpenFreeMap. Rutas OSRM.
      </Text>
    </View>
  );
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + space.s, paddingBottom: space.xl, gap: space.m }}
    >
      <Header title="Ajustes" />
      <SettingsContent />
    </ScrollView>
  );
}

export function SettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheetStyles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={sheetStyles.sheet}>
          <ScrollView contentContainerStyle={{ gap: space.m, paddingBottom: space.m }}>
            <Header title="Ajustes" />
            <SettingsContent />
          </ScrollView>
          <PrimaryButton title="Listo" onPress={onClose} style={{ marginHorizontal: space.m }} />
        </View>
      </View>
    </Modal>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.accent, false: colors.border }}
      thumbColor={value ? colors.onAccent : colors.text}
      ios_backgroundColor={colors.border}
    />
  );
}

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          style={[styles.segment, o.value === value && styles.segmentOn]}
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
        >
          <Text style={[styles.segmentText, o.value === value && styles.segmentTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { gap: space.m, paddingHorizontal: space.m },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rowInline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    block: { gap: space.m },
    rowLabel: { ...font.strong, color: colors.text, fontSize: size.m },
    help: { ...font.regular, color: colors.muted, fontSize: size.s, lineHeight: 20 },
    segmented: { flexDirection: 'row', gap: space.s },
    segment: {
      flex: 1,
      height: TOUCH,
      borderRadius: radius.s,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentOn: { borderColor: colors.accent },
    segmentText: { ...font.regular, color: colors.text, fontSize: size.s },
    segmentTextOn: { ...font.strong, color: colors.accent },
    credits: { ...font.regular, color: colors.muted, fontSize: size.xs, textAlign: 'center', lineHeight: 16 },
  }),
);
