import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DriverColors, DriverRadii } from '../../theme/driverUi';

type Props = {
  /** Sol geri (trip-details dışında nadiren) */
  showBack?: boolean;
  onBack?: () => void;
  /** Sağ bildirim */
  showBell?: boolean;
  onBellPress?: () => void;
  /** SEFERDE / PLANLI / SEFER YOK */
  statusLabel: string;
  statusPulse?: boolean;
};

export function DriverAppHeader({
  showBack,
  onBack,
  showBell,
  onBellPress,
  statusLabel,
  statusPulse = true,
}: Props) {
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, Platform.OS === 'android' ? 8 : 0);

  return (
    <View style={[styles.wrap, { paddingTop: top + 8 }]}>
      <View style={styles.row}>
        <View style={styles.leftCluster}>
          {showBack ? (
            <TouchableOpacity onPress={onBack} style={styles.iconBtn} hitSlop={12}>
              <MaterialIcons name="arrow-back" size={22} color={DriverColors.text} />
            </TouchableOpacity>
          ) : null}
          <View style={styles.brand}>
            <MaterialIcons name="local-shipping" size={26} color={DriverColors.accent} />
            <Text style={styles.brandText}>ROUTEMASTER</Text>
          </View>
        </View>

        <View style={styles.right}>
          <View style={styles.pill}>
            {statusPulse ? <View style={styles.pulseDot} /> : null}
            <Text style={styles.pillText}>{statusLabel}</Text>
          </View>
          {showBell ? (
            <TouchableOpacity
              style={styles.bell}
              onPress={onBellPress}
              hitSlop={8}
              accessibilityLabel="Bildirimler"
            >
              <MaterialIcons name="notifications-none" size={22} color={DriverColors.text} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 8 }} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: DriverColors.bgElevated,
    paddingBottom: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DriverColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leftCluster: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 4 },
  iconBtn: { width: 40, height: 40, justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandText: {
    color: DriverColors.text,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: DriverRadii.pill,
    backgroundColor: DriverColors.tertiaryContainer,
    borderWidth: 1,
    borderColor: DriverColors.borderStrong,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DriverColors.accent,
  },
  pillText: {
    color: DriverColors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DriverColors.white10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
