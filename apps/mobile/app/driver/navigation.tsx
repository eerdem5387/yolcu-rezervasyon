import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DriverAppHeader } from '../../src/components/driver/DriverAppHeader';
import { DriverBottomNav } from '../../src/components/driver/DriverBottomNav';
import { DriverColors, DriverRadii } from '../../src/theme/driverUi';
import { useDriverDashboard } from '../../src/hooks/useDriverDashboard';
import { api } from '../../src/lib/api';
import type { DriverReservation } from '../../src/types/driver-dashboard';

const { height: SCREEN_H } = Dimensions.get('window');
const MAP_MIN_H = Math.min(320, SCREEN_H * 0.42);

export default function DriverNavigationScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch, isFetching } = useDriverDashboard();

  const trip = data?.trip ?? null;
  const next = data?.nextReservation ?? null;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['driver-dashboard'] });

  const patchReservation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/reservations/${id}/status`, { status });
    },
    onSuccess: () => invalidate(),
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      Alert.alert('Hata', typeof msg === 'string' ? msg : 'İşlem yapılamadı.');
    },
  });

  const patchTripStatus = useMutation({
    mutationFn: async ({ tripId, status }: { tripId: string; status: string }) => {
      await api.patch(`/driver/trips/${tripId}/status`, { status });
    },
    onSuccess: () => invalidate(),
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      Alert.alert('Hata', typeof msg === 'string' ? msg : 'Sefer durumu güncellenemedi.');
    },
  });

  const handlePickedUp = (r: DriverReservation) => {
    Alert.alert('Yolcu alındı', `${r.passenger.name} — Koltuk ${r.seatNumber}`, [
      { text: 'İptal', style: 'cancel' },
      { text: 'Onayla', onPress: () => patchReservation.mutate({ id: r.id, status: 'ONBOARD' }) },
    ]);
  };

  const handleNoShow = (r: DriverReservation) => {
    Alert.alert('Durakta değil', `${r.passenger.name} — Koltuk ${r.seatNumber}`, [
      { text: 'İptal', style: 'cancel' },
      { text: 'Onayla', onPress: () => patchReservation.mutate({ id: r.id, status: 'MISSED' }) },
    ]);
  };

  const statusLabel = !trip ? 'SEFER YOK' : trip.status === 'IN_PROGRESS' ? 'SEFERDE' : 'PLANLI';

  const departureLabel = trip
    ? new Date(trip.departureTime).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  const etaLabel = trip
    ? new Date(
        new Date(trip.departureTime).getTime() + (trip.route.estimatedMinutes ?? 0) * 60_000
      ).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    : '—';

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DriverAppHeader statusLabel={statusLabel} statusPulse={Boolean(trip && trip.status === 'IN_PROGRESS')} />

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={DriverColors.accent} size="large" />
          <Text style={styles.muted}>Sefer bilgisi yükleniyor…</Text>
        </View>
      ) : isError ? (
        <ScrollView contentContainerStyle={styles.centerScroll}>
          <Text style={styles.errorText}>Veri alınamadı. Oturum açık mı?</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryText}>Yenile</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : !trip ? (
        <ScrollView contentContainerStyle={styles.centerScroll}>
          <MaterialIcons name="event-busy" size={48} color={DriverColors.textSecondary} />
          <Text style={styles.emptyTitle}>Atanmış sefer yok</Text>
          <Text style={styles.muted}>
            Yönetim panelinden size sefer atandığında burada görünecek.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryText}>Yenile</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <View style={styles.main}>
          {trip.status === 'SCHEDULED' && (
            <TouchableOpacity
              style={styles.startBanner}
              onPress={() => patchTripStatus.mutate({ tripId: trip.id, status: 'IN_PROGRESS' })}
              disabled={patchTripStatus.isPending}
            >
              <Text style={styles.startBannerText}>
                {patchTripStatus.isPending ? 'Başlatılıyor…' : 'Seferi başlat (yola çık)'}
              </Text>
            </TouchableOpacity>
          )}

          <View style={[styles.mapShell, { minHeight: MAP_MIN_H }]}>
            <View style={styles.mapBg} />
            <View style={styles.mapTint} />
            <View style={styles.mapGradientTop} />
            <View style={styles.mapGradientBottom} />

            <View style={styles.floatLeft}>
              <View style={styles.turnCard}>
                <View style={styles.turnIconWrap}>
                  <MaterialIcons name="navigation" size={32} color={DriverColors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.turnLabel}>Sonraki dönüş</Text>
                  <Text style={styles.turnStreet} numberOfLines={2}>
                    {next?.pickupPoint?.name ?? 'Rota hazır'}
                  </Text>
                  <Text style={styles.turnHint}>Takip edilen güzergah</Text>
                </View>
              </View>
            </View>

            <View style={styles.floatRight}>
              <View style={styles.etaCard}>
                <Text style={styles.etaBig}>{etaLabel}</Text>
                <View style={styles.etaRow}>
                  <MaterialIcons name="place" size={16} color={DriverColors.textSecondary} />
                  <Text style={styles.etaSub}>Kalan mesafe: yaklaşık</Text>
                </View>
                <Text style={styles.etaDist}>— km</Text>
              </View>
            </View>

            <View style={styles.mapBadgeRow}>
              <View style={styles.mapBadge}>
                <MaterialIcons name="explore" size={14} color={DriverColors.accent} />
                <Text style={styles.mapBadgeText}>Yön: güzergah</Text>
              </View>
              <View style={styles.mapBadge}>
                <MaterialIcons name="timer" size={14} color={DriverColors.accent} />
                <Text style={styles.mapBadgeText}>— km/s</Text>
              </View>
            </View>

            <View style={styles.mapBus}>
              <MaterialIcons name="directions-bus" size={28} color={DriverColors.text} />
            </View>
          </View>

          <View style={styles.passengerSheet}>
            <View style={styles.passengerTop}>
              <View style={styles.avatarCol}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{next ? initials(next.passenger.name) : '—'}</Text>
                </View>
                {next ? (
                  <View style={styles.seatBadge}>
                    <Text style={styles.seatBadgeText}>{next.seatNumber}</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.paxLabel}>Sıradaki yolcu</Text>
                {next ? (
                  <>
                    <Text style={styles.paxName}>{next.passenger.name}</Text>
                    <View style={styles.paxLocRow}>
                      <MaterialIcons name="location-on" size={16} color={DriverColors.textSecondary} />
                      <Text style={styles.paxLoc} numberOfLines={2}>
                        {next.pickupPoint.name}
                      </Text>
                    </View>
                    <Text style={styles.paxPhone}>{next.passenger.phone}</Text>
                  </>
                ) : (
                  <Text style={styles.mutedInline}>Bekleyen biniş yok</Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.chatIconBtn}
                onPress={() => router.push('/driver/messages')}
                accessibilityLabel="Mesajlar"
              >
                <MaterialIcons name="forum" size={24} color={DriverColors.text} />
              </TouchableOpacity>
            </View>

            {next ? (
              <View style={styles.actionGrid}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.actionPickup]}
                  onPress={() => handlePickedUp(next)}
                  disabled={patchReservation.isPending}
                  activeOpacity={0.9}
                >
                  <MaterialIcons name="check-circle" size={32} color="#fff" />
                  <Text style={styles.actionBtnText}>Alındı</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.actionNoShow]}
                  onPress={() => handleNoShow(next)}
                  disabled={patchReservation.isPending}
                  activeOpacity={0.9}
                >
                  <MaterialIcons name="person-off" size={32} color="#fff" />
                  <Text style={styles.actionBtnText}>Durakta değil</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.linkDetails} onPress={() => router.push('/driver/trip-details')}>
                <Text style={styles.linkDetailsText}>Sefer özeti ve duraklar →</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.departHint}>Kalkış: {departureLabel} · Doluluk {trip.occupancyLabel}</Text>

          {isFetching && !isLoading ? (
            <Text style={styles.syncHint}>Güncelleniyor…</Text>
          ) : null}
        </View>
      )}

      <DriverBottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DriverColors.bg },
  main: { flex: 1 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  centerScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  muted: { color: DriverColors.textSecondary, textAlign: 'center', fontSize: 14 },
  mutedInline: { color: DriverColors.textSecondary, fontSize: 14, marginTop: 4 },
  emptyTitle: { color: DriverColors.text, fontSize: 18, fontWeight: '800' },
  errorText: { color: DriverColors.danger, textAlign: 'center' },
  retryBtn: {
    marginTop: 8,
    backgroundColor: DriverColors.surface,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: DriverRadii.md,
  },
  retryText: { color: DriverColors.accent, fontWeight: '800' },
  startBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: DriverColors.surface,
    borderRadius: DriverRadii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: DriverColors.borderStrong,
  },
  startBannerText: { color: DriverColors.accent, fontWeight: '900', textAlign: 'center', fontSize: 14 },
  mapShell: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: DriverRadii.sheet,
    overflow: 'hidden',
    backgroundColor: DriverColors.bgElevated,
  },
  mapBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0a1f3d',
  },
  mapTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3,22,54,0.75)',
  },
  mapGradientTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '25%',
    backgroundColor: 'rgba(3,22,54,0.95)',
  },
  mapGradientBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '35%',
    backgroundColor: 'rgba(3,22,54,0.88)',
  },
  floatLeft: { position: 'absolute', left: 12, top: 12, right: '38%', zIndex: 2 },
  floatRight: { position: 'absolute', right: 12, top: 12, zIndex: 2, maxWidth: '42%' },
  turnCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: DriverRadii.lg,
    backgroundColor: 'rgba(3,22,54,0.92)',
    borderLeftWidth: 4,
    borderLeftColor: DriverColors.accent,
  },
  turnIconWrap: {
    width: 44,
    height: 44,
    borderRadius: DriverRadii.sm,
    backgroundColor: 'rgba(107,254,156,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnLabel: {
    color: DriverColors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  turnStreet: { color: DriverColors.text, fontSize: 20, fontWeight: '900', lineHeight: 24 },
  turnHint: { color: DriverColors.textMuted, fontSize: 12, marginTop: 4, fontWeight: '600' },
  etaCard: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: DriverRadii.lg,
    backgroundColor: 'rgba(26,43,76,0.9)',
    alignItems: 'flex-end',
  },
  etaBig: {
    color: DriverColors.accent,
    fontSize: 28,
    fontWeight: '900',
  },
  etaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  etaSub: { color: DriverColors.textSecondary, fontSize: 12, fontWeight: '700' },
  etaDist: { color: DriverColors.text, fontSize: 13, fontWeight: '800', marginTop: 2 },
  mapBadgeRow: {
    position: 'absolute',
    bottom: 56,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    zIndex: 1,
  },
  mapBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: DriverRadii.pill,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: DriverColors.border,
  },
  mapBadgeText: { color: DriverColors.accent, fontSize: 11, fontWeight: '800' },
  mapBus: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: DriverColors.bgElevated,
    borderWidth: 2,
    borderColor: DriverColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  passengerSheet: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 20,
    borderRadius: DriverRadii.sheet,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: DriverColors.border,
  },
  passengerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, marginBottom: 20 },
  avatarCol: { position: 'relative' },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: DriverRadii.lg,
    backgroundColor: DriverColors.surface,
    borderWidth: 3,
    borderColor: 'rgba(107,254,156,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: DriverColors.accent, fontSize: 22, fontWeight: '900' },
  seatBadge: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    backgroundColor: DriverColors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: DriverRadii.sm,
  },
  seatBadgeText: { color: DriverColors.onAccent, fontWeight: '900', fontSize: 13 },
  paxLabel: {
    color: DriverColors.accent,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  paxName: { color: DriverColors.text, fontSize: 26, fontWeight: '900' },
  paxLocRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  paxLoc: { color: DriverColors.textSecondary, fontSize: 13, flex: 1, fontWeight: '600' },
  paxPhone: { color: '#9ecbff', fontSize: 13, marginTop: 4, fontWeight: '600' },
  chatIconBtn: {
    width: 52,
    height: 52,
    borderRadius: DriverRadii.lg,
    backgroundColor: DriverColors.white5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionGrid: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    borderRadius: DriverRadii.xl,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 8,
  },
  actionPickup: { backgroundColor: DriverColors.greenCta },
  actionNoShow: { backgroundColor: DriverColors.orange },
  actionBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  linkDetails: { paddingVertical: 12, alignItems: 'center' },
  linkDetailsText: { color: DriverColors.accent, fontWeight: '800', fontSize: 14 },
  departHint: {
    textAlign: 'center',
    color: DriverColors.textMuted,
    fontSize: 12,
    marginTop: 10,
    marginBottom: 4,
  },
  syncHint: { textAlign: 'center', color: DriverColors.textMuted, fontSize: 11, marginBottom: 4 },
});
