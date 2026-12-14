import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, font, type Palette, radius, size, space, themed, TOUCH } from './theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Components that also live on the drive screen take its palette; elsewhere they follow the theme. */
interface Paletted {
  palette?: Palette;
}

/** Header row: icon button left, title, icon button right. `boxed` gives the title a background, to go over a map. */
export function Header({
  title,
  left,
  right,
  boxed,
  palette = colors,
}: { title: string; left?: ReactNode; right?: ReactNode; boxed?: boolean } & Paletted) {
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>{left}</View>
      <View style={[styles.headerTitle, boxed && styles.headerTitleBoxed]}>
        <Text style={[styles.headerText, { color: palette.text }]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <View style={styles.headerSide}>{right}</View>
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  palette = colors,
}: { icon: IconName; onPress: () => void; label: string } & Paletted) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={20} color={palette.text} />
    </Pressable>
  );
}

/** Bordered container, the building block of every screen. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

interface ButtonProps {
  title: string;
  onPress: () => void;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}

/** The main action. One per screen: it is the only thing filled with the accent. */
export function PrimaryButton({
  title,
  onPress,
  icon,
  disabled,
  style,
  palette = colors,
}: ButtonProps & { disabled?: boolean } & Paletted) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.accent, borderColor: palette.accent },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={palette.onAccent} />}
      <Text style={[styles.buttonText, { color: palette.onAccent }]}>{title}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ title, onPress, icon, style }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed, style]}
    >
      {icon && <Ionicons name={icon} size={20} color={colors.text} />}
      <Text style={[styles.buttonText, { color: colors.text }]}>{title}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.section}>{children}</Text>;
}

/** A figure in mono with its label underneath. */
export function Stat({
  label,
  value,
  color,
  large,
  palette = colors,
}: { label: string; value: string; color?: string; large?: boolean } & Paletted) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, large && styles.statValueLarge, { color: color ?? palette.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: palette.muted }]}>{label}</Text>
    </View>
  );
}

/** `filled` of `total` blocks, like a terminal progress bar. */
export function SegmentBar({ filled, total }: { filled: number; total: number }) {
  return (
    <View style={styles.segmentBar}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.segment, i < filled && styles.segmentOn]} />
      ))}
    </View>
  );
}

/** Backdrop and surface shared by the bottom sheets. */
export const sheetStyles = themed(() =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.backdrop },
    sheet: {
      maxHeight: '90%',
      backgroundColor: colors.bg,
      borderTopLeftRadius: radius.m,
      borderTopRightRadius: radius.m,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: colors.border,
      paddingTop: space.m,
      paddingBottom: space.xl,
    },
  }),
);

const styles = themed(() =>
  StyleSheet.create({
    pressed: { opacity: 0.7 },
    disabled: { opacity: 0.4 },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m, gap: space.s, minHeight: TOUCH },
    headerSide: { width: TOUCH },
    headerTitle: { flex: 1, height: TOUCH, justifyContent: 'center' },
    headerTitleBoxed: {
      backgroundColor: colors.bg,
      borderRadius: radius.s,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerText: { ...font.strong, fontSize: size.m, textAlign: 'center' },
    iconButton: {
      width: TOUCH,
      height: TOUCH,
      borderRadius: radius.s,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    panel: {
      backgroundColor: colors.bg,
      borderRadius: radius.m,
      borderWidth: 1,
      borderColor: colors.border,
      padding: space.m,
    },
    button: {
      flexDirection: 'row',
      gap: space.s,
      height: 48,
      paddingHorizontal: space.m,
      borderRadius: radius.s,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondary: { backgroundColor: colors.bg, borderColor: colors.border },
    buttonText: { ...font.strong, fontSize: size.m },
    section: { ...font.strong, fontSize: size.s, color: colors.muted },
    stat: { alignItems: 'center', gap: space.half },
    statValue: { ...font.monoStrong, fontSize: size.l },
    statValueLarge: { fontSize: size.xl },
    statLabel: { ...font.regular, fontSize: size.xs },
    segmentBar: { flexDirection: 'row', gap: space.half },
    segment: { width: 12, height: 8, borderRadius: 2, backgroundColor: colors.border },
    segmentOn: { backgroundColor: colors.accent },
  }),
);
