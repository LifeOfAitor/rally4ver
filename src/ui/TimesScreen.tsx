import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatKm, formatTime } from '../core/format';
import { listAllRuns, listStages, type RunSummary, type Stage } from '../data/stageStore';
import { Header, Panel, SectionTitle, Stat } from './kit';
import { colors, font, size, space, themed } from './theme';

function shortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function TimesScreen() {
  const insets = useSafeAreaInsets();
  const [stages, setStages] = useState<Stage[]>([]);
  const [runs, setRuns] = useState<RunSummary[]>([]);

  const reload = useCallback(() => {
    listStages()
      .then(setStages)
      .catch(() => {});
    listAllRuns()
      .then(setRuns)
      .catch(() => {});
  }, []);
  useEffect(reload, [reload]);

  const byId = new Map(stages.map((s) => [s.id, s]));
  const km = runs.reduce((sum, r) => sum + (byId.get(r.stageId)?.distance ?? 0), 0);
  const bestOf = (id: number) => {
    const times = runs.filter((r) => r.stageId === id).map((r) => r.total);
    return times.length ? Math.min(...times) : null;
  };
  const withRuns = stages.filter((s) => runs.some((r) => r.stageId === s.id));

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.s }]}
    >
      <Header title="Tiempos" />

      <Panel style={styles.stats}>
        <Stat value={String(runs.length)} label="salidas" />
        <Stat value={formatKm(km)} label="recorridos" />
        <Stat value={String(withRuns.length)} label="tramos" />
      </Panel>

      {withRuns.length > 0 && (
        <>
          <SectionTitle>Mejores tiempos</SectionTitle>
          <Panel style={styles.list}>
            {withRuns.map((s) => (
              <View key={s.id} style={styles.row}>
                <Text style={styles.name} numberOfLines={1}>
                  {s.name}
                </Text>
                <Text style={[styles.time, styles.best]}>{formatTime(bestOf(s.id)!)}</Text>
              </View>
            ))}
          </Panel>
        </>
      )}

      <SectionTitle>Historial</SectionTitle>
      {runs.length === 0 ? (
        <Text style={styles.empty}>Cuando completes un tramo desde la salida, tus tiempos aparecerán aquí.</Text>
      ) : (
        <Panel style={styles.list}>
          {runs.slice(0, 30).map((r, i) => (
            <View key={i} style={styles.row}>
              <View style={styles.run}>
                <Text style={styles.name} numberOfLines={1}>
                  {byId.get(r.stageId)?.name ?? 'Tramo borrado'}
                </Text>
                <Text style={styles.date}>{shortDate(r.finishedAt)}</Text>
              </View>
              <Text style={[styles.time, r.total === bestOf(r.stageId) && styles.best]}>{formatTime(r.total)}</Text>
            </View>
          ))}
        </Panel>
      )}
    </ScrollView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: space.m, paddingBottom: space.xl, gap: space.m },
    stats: { flexDirection: 'row', justifyContent: 'space-around' },
    list: { gap: space.m },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
    run: { flex: 1, gap: space.half },
    name: { ...font.regular, flexShrink: 1, flexGrow: 1, fontSize: size.m, color: colors.text },
    date: { ...font.mono, fontSize: size.xs, color: colors.muted },
    time: { ...font.monoStrong, fontSize: size.m, color: colors.text },
    best: { color: colors.accent },
    empty: {
      ...font.regular,
      color: colors.muted,
      fontSize: size.m,
      lineHeight: 24,
      textAlign: 'center',
      padding: space.l,
    },
  }),
);
