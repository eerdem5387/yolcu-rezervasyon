import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/auth.store';
import { DriverAppHeader } from '../../src/components/driver/DriverAppHeader';
import { DriverBottomNav } from '../../src/components/driver/DriverBottomNav';
import { DriverColors, DriverRadii } from '../../src/theme/driverUi';
import { useDriverDashboard } from '../../src/hooks/useDriverDashboard';

export default function DriverProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data: dash } = useDriverDashboard();
  const trip = dash?.trip;
  const statusLabel = !trip ? 'SEFER YOK' : trip.status === 'IN_PROGRESS' ? 'SEFERDE' : 'PLANLI';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DriverAppHeader
        statusLabel={statusLabel}
        statusPulse={Boolean(trip && trip.status === 'IN_PROGRESS')}
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.avatarRing}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{(user?.name ?? '?').charAt(0).toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.name}>{user?.name ?? 'Şoför'}</Text>
        <Text style={styles.role}>Profil ve hesap</Text>

        <View style={styles.card}>
          <View style={styles.row}>
            <MaterialIcons name="mail-outline" size={22} color={DriverColors.accent} />
            <View style={styles.rowText}>
              <Text style={styles.label}>E-posta</Text>
              <Text style={styles.value}>{user?.email ?? '—'}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <MaterialIcons name="phone-android" size={22} color={DriverColors.accent} />
            <View style={styles.rowText}>
              <Text style={styles.label}>Telefon</Text>
              <Text style={styles.value}>{user?.phone ?? '—'}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.logout}
          onPress={() => {
            logout();
            router.replace('/welcome');
          }}
          activeOpacity={0.9}
        >
          <MaterialIcons name="logout" size={22} color="#fecaca" />
          <Text style={styles.logoutText}>Çıkış yap</Text>
        </TouchableOpacity>
      </ScrollView>

      <DriverBottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DriverColors.bg },
  scroll: { paddingHorizontal: 20, paddingBottom: 120 },
  avatarRing: {
    alignSelf: 'center',
    marginTop: 8,
    padding: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(107, 254, 156, 0.4)',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: DriverColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { color: DriverColors.accent, fontSize: 36, fontWeight: '900' },
  name: {
    textAlign: 'center',
    color: DriverColors.text,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 16,
  },
  role: {
    textAlign: 'center',
    color: DriverColors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 24,
  },
  card: {
    backgroundColor: DriverColors.bgElevated,
    borderRadius: DriverRadii.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: DriverColors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowText: { flex: 1 },
  label: {
    color: DriverColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  value: { color: DriverColors.text, fontSize: 16, fontWeight: '700' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: DriverColors.border,
    marginVertical: 16,
  },
  logout: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(127, 29, 29, 0.45)',
    borderRadius: DriverRadii.lg,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
  },
  logoutText: { color: '#fecaca', fontWeight: '900', fontSize: 15 },
});
