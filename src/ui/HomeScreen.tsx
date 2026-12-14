import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatKm, formatTime } from '../core/format';
import { deleteStage, listAllRuns, listStages, type RunSummary, type Stage } from '../data/stageStore';
import { Header, Panel, PrimaryButton, SegmentBar } from './kit';
import { colors, font, size, space, themed } from './theme';

interface Props {
  onNew: () => void;
  onOpen: (stage: Stage) => void;
}

/** "Lunes, 23 de noviembre" */
function today(): string {
  const s = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function HomeScreen({ onNew, onOpen }: Props) {
  const insets = useSafeAreaInsets();
  const [stages, setStages] = useState<Stage[] | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);

  const reload = useCallback(() => {
    listStages()
      .then(setStages)
      .catch(() => setStages([]));
    listAllRuns()
      .then(setRuns)
      .catch(() => setRuns([]));
  }, []);
  useEffect(reload, [reload]);

  function confirmDelete(stage: Stage) {
    Alert.alert(stage.name, '¿Borrar este tramo y sus tiempos?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => deleteStage(stage.id).then(reload) },
    ]);
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s }]}
    >
      <View>
        <Header title="Mis tramos" />
        <Text style={styles.date}>{today()}</Text>
      </View>

      {stages?.length === 0 && (
        <Text style={styles.empty}>
          Crea tu primer tramo: márcalo en el mapa o pega un enlace de Google Maps.
        </Text>
      )}

      {stages?.map((s) => (
        <StageRow
          key={s.id}
          stage={s}
          runs={runs.filter((r) => r.stageId === s.id)}
          onPress={() => onOpen(s)}
          onLongPress={() => confirmDelete(s)}
        />
      ))}

      <PrimaryButton title="Nuevo tramo" icon="add" onPress={onNew} />
    </ScrollView>
  );
}

function StageRow({
  stage,
  runs,
  onPress,
  onLongPress,
}: {
  stage: Stage;
  runs: RunSummary[];
  onPress: () => void;
  onLongPress: () => void;
}) {
  const best = runs.length ? Math.min(...runs.map((r) => r.total)) : null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Panel style={styles.stage}>
        <View style={styles.line}>
          <Text style={styles.name} numberOfLines={2}>
            {stage.name}
          </Text>
          <Text style={styles.km}>{formatKm(stage.distance)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.meta}>
            {runs.length} {runs.length === 1 ? 'salida' : 'salidas'}
            {best !== null ? ` · mejor ${formatTime(best)}` : ''}
          </Text>
          <SegmentBar filled={Math.min(runs.length, MAX_BLOCKS)} total={MAX_BLOCKS} />
        </View>
      </Panel>
    </Pressable>
  );
}

const MAX_BLOCKS = 7;

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.m, paddingBottom: space.xl, gap: space.m },
    date: { ...font.regular, textAlign: 'center', color: colors.muted, fontSize: size.s },
    empty: {
      ...font.regular,
      color: colors.muted,
      fontSize: size.m,
      lineHeight: 24,
      textAlign: 'center',
      padding: space.l,
    },
    stage: { gap: space.s },
    line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
    name: { ...font.strong, flex: 1, fontSize: size.m, color: colors.text },
    km: { ...font.monoStrong, fontSize: size.m, color: colors.text },
    meta: { ...font.mono, flex: 1, fontSize: size.xs, color: colors.muted },
  }),
);
