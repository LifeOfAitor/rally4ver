import Ionicons from '@expo/vector-icons/Ionicons';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatKm, formatTime } from '../core/format';
import { generatePacenotes, type Pacenote } from '../core/pacenotes';
import { buildPath } from '../core/path';
import { noteLabel } from '../core/phrase';
import { formatDelta } from '../core/timer';
import { settingsStore, updateSettings } from '../data/settings';
import type { Stage } from '../data/stageStore';
import { driveStore, loadStage, unloadStage } from '../engine/drive';
import { startTracking, stopTracking } from '../engine/tracking';
import { Header, IconButton, Panel, PrimaryButton, SecondaryButton, Stat } from './kit';
import { SettingsSheet } from './SettingsSheet';
import { StageMap } from './StageMap';
import { colors, font, night, radius, size, space, themed, TOUCH } from './theme';

/** Same as the session's default start radius. */
const START_RADIUS_M = 80;

interface Props {
  stage: Stage;
  onEdit: () => void;
  onClose: () => void;
}

export function DriveScreen({ stage, onEdit, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [driving, setDriving] = useState(false);
  const [disclaimer, setDisclaimer] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { session, bestTime, noteCount, stageLength, newRecord } = driveStore.use((s) => s);
  const voiceEnabled = settingsStore.use((s) => s.voiceEnabled);

  useEffect(() => {
    void loadStage(stage);
    return () => {
      void stopTracking();
      unloadStage();
    };
  }, [stage]);

  async function begin() {
    setDisclaimer(false);
    await loadStage(stage); // fresh session (and settings) every time
    const mode = await startTracking();
    if (mode === 'denied') {
      Alert.alert('Sin ubicación', 'Rally4ver necesita tu ubicación para saber en qué punto del tramo estás.');
      return;
    }
    setDriving(true);
  }

  async function stop() {
    await stopTracking();
    setDriving(false);
    await loadStage(stage);
  }

  if (driving && session) {
    return (
      <View style={[styles.night, { paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.m }]}>
        <StatusBar style="light" />
        <Header
          title={stage.name}
          palette={night}
          left={<IconButton icon="close" label="Parar" onPress={stop} palette={night} />}
          right={
            <IconButton
              icon={voiceEnabled ? 'volume-high-outline' : 'volume-mute-outline'}
              label={voiceEnabled ? 'Silenciar' : 'Activar voz'}
              onPress={() => updateSettings({ voiceEnabled: !voiceEnabled })}
              palette={night}
            />
          }
        />
        <Driving session={session} stageLength={stageLength} bestTime={bestTime} newRecord={newRecord} onDone={stop} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.s, paddingBottom: insets.bottom + space.m }]}>
      <Header
        title="Tramo"
        left={<IconButton icon="chevron-back" label="Volver" onPress={onClose} />}
        right={<IconButton icon="options-outline" label="Ajustes" onPress={() => setSettingsOpen(true)} />}
      />
      <Ready
        stage={stage}
        distance={stageLength}
        noteCount={noteCount}
        bestTime={bestTime}
        onEdit={onEdit}
        onStart={() => setDisclaimer(true)}
      />
      <Disclaimer visible={disclaimer} onAccept={begin} onCancel={() => setDisclaimer(false)} />
      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </View>
  );
}

function Ready({
  stage,
  distance,
  noteCount,
  bestTime,
  onEdit,
  onStart,
}: {
  stage: Stage;
  distance: number;
  noteCount: number;
  bestTime: number | null;
  onEdit: () => void;
  onStart: () => void;
}) {
  const { path, notes } = useMemo(() => {
    const p = buildPath(stage.route);
    return { path: p, notes: generatePacenotes(p) };
  }, [stage]);

  return (
    <View style={styles.ready}>
      <Text style={styles.stageName} numberOfLines={2}>
        {stage.name}
      </Text>
      <View style={styles.mapCard}>
        <StageMap stops={stage.stops} route={stage.route} path={path} notes={notes} />
      </View>
      <Panel style={styles.statsCard}>
        <Stat label="distancia" value={formatKm(distance)} />
        <Stat label="notas" value={String(noteCount)} />
        <Stat label="mejor tiempo" value={bestTime ? formatTime(bestTime) : '—'} />
      </Panel>
      <Text style={styles.readyHelp}>
        Pon tu navegador (Google Maps, Waze…) y deja Rally4ver en segundo plano: las notas se cantan solas desde la
        salida.
      </Text>
      <View style={{ flex: 1 }} />
      <SecondaryButton title="Editar ruta" icon="map-outline" onPress={onEdit} />
      <PrimaryButton title="Empezar tramo" icon="flag-outline" onPress={onStart} />
    </View>
  );
}

function Driving({
  session,
  stageLength,
  bestTime,
  newRecord,
  onDone,
}: {
  session: NonNullable<ReturnType<typeof driveStore.get>['session']>;
  stageLength: number;
  bestTime: number | null;
  newRecord: boolean;
  onDone: () => void;
}) {
  useKeepAwake();
  const liveDelta = settingsStore.use((s) => s.liveDelta);
  const { status, upcoming, following, toUpcoming, s, speed, toStart, elapsed, delta, finishTime, timed } = session;

  if (status === 'finished') {
    return (
      <View style={styles.finish}>
        <Ionicons name="flag-outline" size={44} color={night.muted} />
        <Text style={styles.finishTitle}>META</Text>
        {finishTime !== null ? (
          <Text style={styles.finishTime}>{formatTime(finishTime)}</Text>
        ) : (
          <Text style={styles.nightHelp}>Sin tiempo: empezaste a mitad de tramo o hubo un salto de GPS.</Text>
        )}
        {newRecord && <Text style={styles.record}>¡Mejor tiempo!</Text>}
        {!newRecord && bestTime !== null && finishTime !== null && (
          <Text style={styles.nightHelp}>Mejor: {formatTime(bestTime)}</Text>
        )}
        <PrimaryButton title="Volver" onPress={onDone} palette={night} style={styles.finishButton} />
      </View>
    );
  }

  const tight = !!upcoming && (upcoming.hairpin || upcoming.grade <= 2);
  return (
    <View style={styles.driving}>
      <StatusStrip status={status} s={s} stageLength={stageLength} toStart={toStart} />

      <View style={[styles.noteCard, tight && styles.noteCardTight]}>
        <Text style={[styles.noteText, tight && styles.noteTextTight]} adjustsFontSizeToFit numberOfLines={1}>
          {upcoming ? noteLabel(upcoming) : 'A META'}
        </Text>
        {upcoming && toUpcoming !== null && (
          <Text style={[styles.noteDistance, tight && styles.noteTextTight]}>
            {toUpcoming < 5 ? 'ahora' : `a ${Math.round(toUpcoming / 10) * 10} m`}
          </Text>
        )}
      </View>

      {upcoming && following && (
        <View style={styles.followingRow}>
          <Text style={styles.followingLink}>{linkLabel(upcoming)}</Text>
          <Text style={styles.following} numberOfLines={1} adjustsFontSizeToFit>
            {noteLabel(following)}
          </Text>
        </View>
      )}

      <View style={{ flex: 1 }} />

      <View style={styles.bottomStats}>
        <Stat label="km/h" value={String(Math.round(speed * 3.6))} large palette={night} />
        <Stat label="tiempo" value={timed && elapsed !== null ? formatTime(elapsed) : '—'} large palette={night} />
        {liveDelta && timed && (
          <Stat
            label="vs mejor"
            value={delta !== null ? formatDelta(delta) : '—'}
            color={delta === null ? night.text : delta <= 0 ? night.success : night.danger}
            large
            palette={night}
          />
        )}
      </View>
    </View>
  );
}

function linkLabel(upcoming: Pacenote): string {
  const link = upcoming.link;
  if (link?.kind === 'y') return 'Y';
  if (link?.kind === 'distance') return link.meters > 1000 ? 'RECTA' : String(link.meters);
  return '';
}

function StatusStrip({
  status,
  s,
  stageLength,
  toStart,
}: {
  status: string;
  s: number;
  stageLength: number;
  toStart: number | null;
}) {
  if (status === 'approach') {
    const text =
      toStart === null
        ? 'BUSCANDO GPS…'
        : toStart <= START_RADIUS_M
          ? 'EN LA SALIDA · ¡CUANDO QUIERAS!'
          : `VE A LA SALIDA · ${formatKm(toStart)}`;
    return (
      <View style={styles.strip}>
        <Text style={styles.stripText}>{text}</Text>
      </View>
    );
  }
  if (status === 'offroute') {
    return (
      <View style={[styles.strip, styles.stripDanger]}>
        <Text style={[styles.stripText, styles.stripTextDanger]}>FUERA DE RUTA</Text>
      </View>
    );
  }
  const progress = stageLength > 0 ? Math.min(1, s / stageLength) : 0;
  return (
    <View style={styles.progressWrap}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.progressText}>
        {formatKm(s)} / {formatKm(stageLength)}
      </Text>
    </View>
  );
}

function Disclaimer({ visible, onAccept, onCancel }: { visible: boolean; onAccept: () => void; onCancel: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modal}>
          <Ionicons name="warning-outline" size={32} color={colors.danger} />
          <Text style={styles.modalTitle}>Carretera abierta</Text>
          <Text style={styles.modalText}>
            Esto no es un rally: hay tráfico, peatones y límites de velocidad. Las notas son orientativas y salen de
            datos de mapas que pueden tener errores. Conduce con prudencia; usas Rally4ver bajo tu responsabilidad.
          </Text>
          <Text style={[styles.modalText, font.strong]}>No manipules el móvil mientras conduces.</Text>
          <PrimaryButton title="Entendido" onPress={onAccept} style={{ alignSelf: 'stretch' }} />
          <Pressable onPress={onCancel} style={styles.cancel} accessibilityRole="button">
            <Text style={styles.cancelText}>Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    night: { flex: 1, backgroundColor: night.bg },
    ready: { flex: 1, paddingTop: space.m, paddingHorizontal: space.m, gap: space.m },
    stageName: { ...font.strong, fontSize: size.xl, color: colors.text, textAlign: 'center' },
    mapCard: {
      height: 240,
      borderRadius: radius.m,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    statsCard: { flexDirection: 'row', justifyContent: 'space-around' },
    readyHelp: { ...font.regular, color: colors.muted, fontSize: size.s, lineHeight: 20, textAlign: 'center' },
    driving: { flex: 1, paddingTop: space.m, paddingHorizontal: space.m, gap: space.m },
    strip: {
      borderRadius: radius.s,
      paddingVertical: space.s,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: night.border,
    },
    stripDanger: { backgroundColor: night.danger, borderColor: night.danger },
    stripText: { ...font.strong, color: night.text, fontSize: size.m },
    stripTextDanger: { color: night.onDanger },
    progressWrap: { gap: space.s },
    progressTrack: { height: 8, borderRadius: 4, backgroundColor: night.border, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: night.accent },
    progressText: { ...font.mono, color: night.muted, fontSize: size.s, textAlign: 'right' },
    noteCard: {
      backgroundColor: night.surface,
      borderRadius: radius.m,
      borderWidth: 1,
      borderColor: night.accent,
      paddingVertical: space.xl,
      paddingHorizontal: space.m,
      alignItems: 'center',
      gap: space.s,
    },
    noteCardTight: { backgroundColor: night.danger, borderColor: night.danger },
    noteText: { ...font.monoStrong, color: night.text, fontSize: 60 },
    noteTextTight: { color: night.onDanger },
    noteDistance: { ...font.monoStrong, color: night.text, fontSize: size.xl },
    followingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.m,
      borderRadius: radius.m,
      borderWidth: 1,
      borderColor: night.border,
      padding: space.m,
    },
    followingLink: { ...font.monoStrong, color: night.accent, fontSize: size.l },
    following: { ...font.monoStrong, color: night.text, fontSize: size.xl, flexShrink: 1 },
    bottomStats: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      borderRadius: radius.m,
      borderWidth: 1,
      borderColor: night.border,
      paddingVertical: space.m,
    },
    finish: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m, paddingHorizontal: space.m },
    finishTitle: { ...font.strong, color: night.muted, fontSize: size.l },
    finishTime: { ...font.monoStrong, color: night.text, fontSize: 60 },
    record: { ...font.strong, color: night.success, fontSize: size.l },
    nightHelp: { ...font.regular, color: night.muted, fontSize: size.s, textAlign: 'center' },
    finishButton: { alignSelf: 'stretch', marginTop: space.m },
    modalBackdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'center', padding: space.l },
    modal: {
      backgroundColor: colors.bg,
      borderRadius: radius.m,
      borderWidth: 1,
      borderColor: colors.border,
      padding: space.l,
      alignItems: 'center',
      gap: space.m,
    },
    modalTitle: { ...font.strong, color: colors.text, fontSize: size.l },
    modalText: { ...font.regular, color: colors.text, fontSize: size.m, lineHeight: 24, textAlign: 'center' },
    cancel: { minHeight: TOUCH, paddingHorizontal: space.m, justifyContent: 'center' },
    cancelText: { ...font.regular, color: colors.muted, fontSize: size.m },
  }),
);
