import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatKm } from '../core/format';
import type { LatLon } from '../core/geo';
import { generatePacenotes } from '../core/pacenotes';
import { buildPath } from '../core/path';
import type { RoutedRoute } from '../data/routing';
import { noteLabel } from '../core/phrase';
import { currentLocation } from '../data/location';
import { saveStage, type Stage, type StageSource, updateStage } from '../data/stageStore';
import { ImportLinkSheet } from './ImportLinkSheet';
import { StageMap } from './StageMap';
import { Header, IconButton, PrimaryButton, Stat } from './kit';
import { colors, font, radius, size, space, themed, TOUCH } from './theme';
import { insertStop, reverseStops } from '../core/stops';
import { useRouteDraft } from './useRouteDraft';

interface Props {
  stage?: Stage;
  /** Called with the saved stage, or nothing when leaving without saving. */
  onDone: (saved?: Stage) => void;
}

const SHEET_HEIGHT = 230;

export function RouteEditor({ stage, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const draft = useRouteDraft(stage?.stops ?? [], stage?.route ?? null);
  const { stops, setStops, routes, selected, select, route, path, notes, loading, searching, error } = draft;
  const labels = useMemo(() => routeLabels(routes), [routes]);
  // New stage: open the map where you are instead of on the whole country.
  const [focus, setFocus] = useState<LatLon | null>(stage?.stops[0] ?? null);
  useEffect(() => {
    if (stage) return;
    currentLocation()
      .then((here) => here && setFocus(here))
      .catch(() => {});
  }, [stage]);
  const [name, setName] = useState(stage?.name ?? '');
  const [source, setSource] = useState<StageSource>(stage?.source ?? 'mapa');
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);

  const hint =
    stops.length === 0
      ? 'Toca el mapa para marcar la salida (A)'
      : stops.length === 1
        ? 'Toca el mapa para marcar la llegada (B)'
        : routes.length > 1
          ? 'Toca una ruta gris para elegirla · toca una carretera para pasar por ella'
          : 'Toca una carretera para pasar por ella · arrastra las paradas · tócalas para quitarlas';

  async function useMyLocation() {
    const here = await currentLocation();
    if (!here) {
      Alert.alert('Sin ubicación', 'Activa el permiso de ubicación para usar tu posición como salida.');
      return;
    }
    setStops(stops.length === 0 ? [here] : [here, ...stops.slice(1)]);
  }

  function removeStop(index: number) {
    Alert.alert('Parada', '¿Quitar esta parada?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () => setStops(stops.filter((_, i) => i !== index)),
      },
    ]);
  }

  async function save() {
    if (!route) return;
    setSaving(true);
    try {
      const data = {
        name: name.trim() || 'Tramo sin nombre',
        source,
        stops,
        route: route.coordinates,
        distance: route.distance,
      };
      if (stage) {
        await updateStage(stage.id, data);
        onDone({ ...stage, ...data });
      } else {
        onDone(await saveStage(data));
      }
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <StageMap
        stops={stops}
        route={route?.coordinates ?? null}
        path={path}
        notes={notes}
        bottomInset={SHEET_HEIGHT}
        focus={stops.length === 1 ? stops[0] : focus}
        alternatives={routes
          .map((r, index) => ({ index, coordinates: r.coordinates }))
          .filter((a) => a.index !== selected)}
        onSelectAlternative={select}
        onPress={(p) => setStops(insertStop(stops, p))}
        onMoveStop={(i, p) => setStops(stops.map((s, j) => (j === i ? p : s)))}
        onLongPressStop={removeStop}
      />

      <View style={[styles.top, { paddingTop: insets.top + space.s }]} pointerEvents="box-none">
        <Header
          boxed
          title={stage ? 'Editar tramo' : 'Nuevo tramo'}
          left={<IconButton icon="chevron-back" label="Volver" onPress={() => onDone()} />}
          right={
            <IconButton icon="link" label="Importar enlace de Google Maps o Waze" onPress={() => setImporting(true)} />
          }
        />
        <View style={styles.hintWrap} pointerEvents="none">
          <Text style={styles.hintText}>{hint}</Text>
        </View>
        <View style={styles.tools} pointerEvents="box-none">
          <IconButton icon="locate" label="Salir desde mi ubicación" onPress={useMyLocation} />
          {stops.length >= 2 && (
            <IconButton
              icon="swap-vertical"
              label="Invertir salida y llegada"
              onPress={() => setStops(reverseStops(stops))}
            />
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        style={StyleSheet.absoluteFill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        pointerEvents="box-none"
      >
        <View style={{ flex: 1 }} pointerEvents="none" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.m, minHeight: SHEET_HEIGHT }]}>
          <View style={styles.statsRow}>
            <Stat label="distancia" value={route ? formatKm(route.distance) : '—'} />
            <Stat label="notas" value={route ? String(notes.length) : '—'} />
            <Stat
              label="muy cerradas"
              value={route ? String(notes.filter((n) => n.hairpin || n.grade <= 2).length) : '—'}
            />
            {loading && <ActivityIndicator color={colors.accent} />}
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          {(routes.length > 1 || searching) && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {routes.map((r, i) => (
                <Pressable key={i} style={[styles.alt, i === selected && styles.altOn]} onPress={() => select(i)}>
                  {labels[i].badge && <Text style={styles.badge}>{labels[i].badge}</Text>}
                  <Text style={styles.altTitle}>
                    {formatKm(r.distance)}
                    {Number.isFinite(r.duration) ? ` · ${Math.round(r.duration / 60)} min` : ''}
                  </Text>
                  <Text style={styles.altSummary} numberOfLines={1}>
                    {labels[i].curves} curvas · {r.summary || `Ruta ${i + 1}`}
                  </Text>
                </Pressable>
              ))}
              {searching && (
                <View style={[styles.alt, styles.searching]}>
                  <ActivityIndicator color={colors.accent} size="small" />
                  <Text style={styles.altSummary}>Buscando más{'\n'}carreteras…</Text>
                </View>
              )}
            </ScrollView>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {notes.slice(0, 60).map((n) => {
              const tight = n.hairpin || n.grade <= 2;
              return (
                <View key={n.id} style={[styles.chip, tight && styles.chipTight]}>
                  <Text style={[styles.chipText, tight && styles.chipTextTight]}>{noteLabel(n)}</Text>
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.saveRow}>
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder="Nombre del tramo"
              placeholderTextColor={colors.muted}
            />
            <PrimaryButton title="Guardar" onPress={save} disabled={!route || saving} />
          </View>
        </View>
      </KeyboardAvoidingView>

      <ImportLinkSheet
        visible={importing}
        onClose={() => setImporting(false)}
        onImported={(imported, src, preferredAlternative) => {
          setStops(imported, preferredAlternative);
          setSource(src);
        }}
      />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    top: { position: 'absolute', left: 0, right: 0, gap: space.s },
    hintWrap: { alignItems: 'center', paddingHorizontal: space.m },
    hintText: {
      ...font.regular,
      color: colors.text,
      backgroundColor: colors.bg,
      borderRadius: radius.s,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: space.m,
      paddingVertical: space.s,
      fontSize: size.s,
      overflow: 'hidden',
      textAlign: 'center',
    },
    tools: { alignItems: 'flex-end', paddingHorizontal: space.m, gap: space.s },
    sheet: {
      backgroundColor: colors.bg,
      borderTopLeftRadius: radius.m,
      borderTopRightRadius: radius.m,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: colors.border,
      paddingTop: space.m,
      gap: space.m,
    },
    statsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m, gap: space.l },
    error: { ...font.regular, color: colors.danger, paddingHorizontal: space.m },
    chips: { paddingHorizontal: space.m, gap: space.s, alignItems: 'flex-start' },
    alt: {
      maxWidth: 240,
      minHeight: TOUCH,
      justifyContent: 'center',
      gap: space.half,
      borderRadius: radius.s,
      paddingHorizontal: space.m,
      paddingVertical: space.s,
      borderWidth: 1,
      borderColor: colors.border,
    },
    altOn: { borderColor: colors.accent },
    badge: { ...font.strong, fontSize: size.xs, color: colors.accent },
    searching: { flexDirection: 'row', alignItems: 'center', gap: space.s },
    altTitle: { ...font.monoStrong, color: colors.text, fontSize: size.s },
    altSummary: { ...font.regular, color: colors.muted, fontSize: size.xs },
    chip: {
      borderRadius: radius.s,
      paddingHorizontal: space.s,
      paddingVertical: space.half,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipTight: { backgroundColor: colors.danger, borderColor: colors.danger },
    chipText: { ...font.monoStrong, color: colors.text, fontSize: size.xs },
    chipTextTight: { color: colors.onDanger },
    saveRow: { flexDirection: 'row', gap: space.s, paddingHorizontal: space.m },
    nameInput: {
      ...font.regular,
      flex: 1,
      height: 48,
      color: colors.text,
      backgroundColor: colors.surface,
      borderRadius: radius.s,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: space.m,
      fontSize: size.m,
    },
  }),
);

/** Curves per route and "Más rápida" / "Más curvas" badges to compare them at a glance. */
function routeLabels(routes: RoutedRoute[]): { curves: number; badge: string | null }[] {
  const curves = routes.map((r) => (r.coordinates.length > 1 ? generatePacenotes(buildPath(r.coordinates)).length : 0));
  if (routes.length < 2) return curves.map((c) => ({ curves: c, badge: null }));
  const perKm = curves.map((c, i) => c / Math.max(1, routes[i].distance / 1000));
  const timed = routes.map((r, i) => ({ d: r.duration, i })).filter((x) => Number.isFinite(x.d));
  const fastest = timed.length ? timed.reduce((a, b) => (b.d < a.d ? b : a)).i : -1;
  const curviest = perKm.indexOf(Math.max(...perKm));
  return curves.map((c, i) => ({
    curves: c,
    badge: i === curviest ? 'Más curvas' : i === fastest ? 'Más rápida' : null,
  }));
}
