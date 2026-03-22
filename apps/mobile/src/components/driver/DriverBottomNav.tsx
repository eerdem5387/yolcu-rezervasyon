import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DriverColors, DriverRadii } from '../../theme/driverUi';

type TabKey = 'trip' | 'map' | 'chat' | 'profile';

const TABS: {
  key: TabKey;
  path: '/driver/trip-details' | '/driver/navigation' | '/driver/messages' | '/driver/profile';
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { key: 'trip', path: '/driver/trip-details', label: 'Sefer', icon: 'assignment' },
  { key: 'map', path: '/driver/navigation', label: 'Harita', icon: 'map' },
  { key: 'chat', path: '/driver/messages', label: 'Mesajlar', icon: 'chat-bubble-outline' },
  { key: 'profile', path: '/driver/profile', label: 'Profil', icon: 'person-outline' },
];

export function DriverBottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const p = pathname ?? '';
  const active: TabKey = p.includes('trip-details')
    ? 'trip'
    : p.includes('messages')
      ? 'chat'
      : p.includes('profile')
        ? 'profile'
        : 'map';

  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      {TABS.map((t) => {
        const isActive = active === t.key;
        return (
          <TouchableOpacity
            key={t.key}
            style={[styles.item, isActive && styles.itemActive]}
            onPress={() => router.replace(t.path)}
            activeOpacity={0.85}
          >
            <MaterialIcons
              name={t.icon}
              size={22}
              color={isActive ? DriverColors.accent : DriverColors.textMuted}
            />
            <Text style={[styles.label, isActive && styles.labelActive]}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 10,
    paddingHorizontal: 8,
    backgroundColor: DriverColors.navBg,
    borderTopLeftRadius: DriverRadii.sheet,
    borderTopRightRadius: DriverRadii.sheet,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DriverColors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: { elevation: 12 },
    }),
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: DriverRadii.lg,
    minWidth: 72,
  },
  itemActive: {
    backgroundColor: DriverColors.surface,
  },
  label: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: DriverColors.textMuted,
    textTransform: 'uppercase',
  },
  labelActive: {
    color: DriverColors.accent,
  },
});
