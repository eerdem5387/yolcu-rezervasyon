import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DriverAppHeader } from '../../src/components/driver/DriverAppHeader';
import { DriverBottomNav } from '../../src/components/driver/DriverBottomNav';
import { DriverColors, DriverRadii } from '../../src/theme/driverUi';
import { buildStopTimeline } from '../../src/lib/driverStopTimeline';
import { useDriverDashboard } from '../../src/hooks/useDriverDashboard';
import { api } from '../../src/lib/api';

export default function DriverTripDetailsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useDriverDashboard();

  const trip = data?.trip ?? null;
  const next = data?.nextReservation ?? null;

  const timeline = useMemo(
    () =>
      trip
        ? buildStopTimeline(
            trip.route.stops,
            trip.reservations,
            next,
            trip.status
          )
        : [],
    [trip, next]
  );

  const patchTripStatus = useMutation({
    mutationFn: async ({ tripId, status }: { tripId: string; status: string }) => {
      await api.patch(`/driver/trips/${tripId}/status`, { status });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['driver-dashboard'] }),
    onError: (e: unknown) => {
      const msg =
        e && typeof e === 'object' && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      Alert.alert('Hata', typeof msg === 'string' ? msg : 'İşlem yapılamadı.');
    },
  });

  const handleCompleteTrip = () => {
    if (!trip) return;
    Alert.alert('Seferi tamamla', 'Sefer tamamlandı olarak işaretlenecek.', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Onayla',
        onPress: () => patchTripStatus.mutate({ tripId: trip.id, status: 'COMPLETED' }),
      },
    ]);
  };

  const statusLabel = !trip ? 'SEFER YOK' : trip.status === 'IN_PROGRESS' ? 'SEFERDE' : 'PLANLI';

  const departStr = trip
    ? new Date(trip.departureTime).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  const arriveStr = trip
    ? new Date(
        new Date(trip.departureTime).getTime() + (trip.route.estimatedMinutes ?? 0) * 60_000
      ).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DriverAppHeader
        statusLabel={statusLabel}
        statusPulse={Boolean(trip && trip.status === 'IN_PROGRESS')}
        showBell
        onBellPress={() => Alert.alert('Bildirimler', 'Yakında kullanıma açılacak.')}
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={DriverColors.accent} size="large" />
        </View>
      ) : isError || !trip ? (
        <View style={styles.center}>
          <Text style={styles.err}>Sefer yüklenemedi.</Text>
          <TouchableOpacity onPress={() => refetch()}>
            <Text style={styles.link}>Yenile</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.routeTitle}>
                {trip.route.startCity} — {trip.route.endCity}
              </Text>
              <View style={styles.metaRow}>
                <MaterialIcons name="schedule" size={16} color={DriverColors.textSecondary} />
                <Text style={styles.metaText}>
                  Kalkış {departStr} · Tahmini varış {arriveStr}
                </Text>
              </View>
            </View>
            <View style={styles.loadBox}>
              <Text style={styles.loadLabel}>Doluluk</Text>
              <Text style={styles.loadValue}>
                {trip.onboardCount}/{trip.vehicle.totalSeats}{' '}
                <Text style={styles.loadUnit}>koltuk</Text>
              </Text>
            </View>
          </View>

          <View style={styles.timelineWrap}>
            <View style={styles.timelineLine} />
            {timeline.map((item, index) => {
              const { stop, role, pendingPickup, boardedOrResolved } = item;
              const isLast = index === timeline.length - 1;

              if (role === 'completed') {
                return (
                  <View key={stop.id} style={[styles.tStop, styles.tStopPast]}>
                    <View style={styles.tIconPast}>
                      <MaterialIcons name="check-circle" size={26} color={DriverColors.textMuted} />
                    </View>
                    <View style={styles.tBody}>
                      <Text style={styles.tPastMeta}>Tamamlandı</Text>
                      <Text style={styles.tPastTitle}>{stop.name}</Text>
                      {boardedOrResolved > 0 ? (
                        <View style={styles.miniBadge}>
                          <MaterialIcons name="group" size={14} color={DriverColors.textSecondary} />
                          <Text style={styles.miniBadgeText}>
                            {boardedOrResolved} yolcu işlendi
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              }

              if (role === 'active') {
                return (
                  <View key={stop.id} style={styles.tStop}>
                    <View style={styles.tIconActive}>
                      <MaterialIcons name="location-on" size={30} color={DriverColors.onAccent} />
                    </View>
                    <View style={styles.tCardActive}>
                      <View style={styles.tCardHead}>
                        <View>
                          <Text style={styles.tNextLabel}>Sonraki durak</Text>
                          <Text style={styles.tNextTitle}>{stop.name}</Text>
                        </View>
                        <View style={styles.onTimeBadge}>
                          <Text style={styles.onTimeText}>Zamanında</Text>
                        </View>
                      </View>
                      <View style={styles.statGrid}>
                        <View style={styles.statCell}>
                          <Text style={styles.statLabel}>Binecek</Text>
                          <Text style={styles.statValue}>
                            <Text style={styles.statNum}>{pendingPickup}</Text>{' '}
                            <Text style={styles.statUnit}>yolcu</Text>
                          </Text>
                        </View>
                        <View style={styles.statCell}>
                          <Text style={styles.statLabel}>İnecek (hat)</Text>
                          <Text style={styles.statValue}>
                            <Text style={styles.statNumWhite}>{trip.onboardCount}</Text>{' '}
                            <Text style={styles.statUnit}>araçta</Text>
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              }

              return (
                <View key={stop.id} style={[styles.tStop, isLast && { paddingBottom: 8 }]}>
                  <View style={styles.tIconFuture}>
                    <MaterialIcons name="flag" size={24} color={DriverColors.textMuted} />
                  </View>
                  <View style={styles.tBody}>
                    <Text style={styles.tFutMeta}>
                      {isLast ? `Varış noktası · tahmini ${arriveStr}` : 'Planlı durak'}
                    </Text>
                    <Text style={styles.tFutTitle}>{stop.name}</Text>
                    {isLast ? (
                      <View style={styles.miniBadgeMuted}>
                        <MaterialIcons name="group" size={14} color={DriverColors.textMuted} />
                        <Text style={styles.miniBadgeTextMuted}>
                          {trip.reservations.filter((r) => r.status === 'ONBOARD').length} araçta
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.mapPreview}>
            <View style={styles.mapPreviewInner}>
              <MaterialIcons name="directions-bus" size={36} color={DriverColors.text} />
              <View style={styles.mapPreviewBadges}>
                <View style={styles.mpBadge}>
                  <MaterialIcons name="explore" size={14} color={DriverColors.accent} />
                  <Text style={styles.mpBadgeTxt}>Güzergah özeti</Text>
                </View>
                <View style={styles.mpBadge}>
                  <MaterialIcons name="local-parking" size={14} color={DriverColors.accent} />
                  <Text style={styles.mpBadgeTxt}>{trip.vehicle.plateNumber}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.quickRow}>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => Alert.alert('Yolcular', 'Detaylar bu ekrandaki durak kartlarında.')}
            >
              <MaterialIcons name="person" size={26} color={DriverColors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => router.push('/driver/messages')}
            >
              <MaterialIcons name="priority-high" size={26} color={DriverColors.text} />
            </TouchableOpacity>
          </View>

          {trip.status === 'IN_PROGRESS' && (
            <TouchableOpacity
              style={styles.cta}
              onPress={handleCompleteTrip}
              disabled={patchTripStatus.isPending}
              activeOpacity={0.9}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.ctaMini}>Aktif görev</Text>
                <Text style={styles.ctaText} numberOfLines={2}>
                  {trip.route.endCity} seferini tamamla
                </Text>
              </View>
              <View style={styles.ctaArrow}>
                <MaterialIcons name="arrow-forward" size={22} color={DriverColors.onAccent} />
              </View>
            </TouchableOpacity>
          )}

          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      <DriverBottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DriverColors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  err: { color: DriverColors.danger, marginBottom: 8 },
  link: { color: DriverColors.accent, fontWeight: '800' },
  scroll: { paddingHorizontal: 20, paddingBottom: 100 },
  heroRow: { flexDirection: 'row', gap: 16, marginBottom: 28, alignItems: 'flex-end' },
  routeTitle: {
    color: DriverColors.text,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 36,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  metaText: { color: DriverColors.textSecondary, fontSize: 15, fontWeight: '600', flex: 1 },
  loadBox: { alignItems: 'flex-end' },
  loadLabel: {
    color: DriverColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  loadValue: { color: DriverColors.accent, fontSize: 22, fontWeight: '900', marginTop: 2 },
  loadUnit: { fontSize: 14, color: DriverColors.textMuted, fontWeight: '600' },
  timelineWrap: { position: 'relative', marginBottom: 24 },
  timelineLine: {
    position: 'absolute',
    left: 27,
    top: 36,
    bottom: 36,
    width: 3,
    borderRadius: 2,
    backgroundColor: DriverColors.surface,
  },
  tStop: { flexDirection: 'row', gap: 18, paddingBottom: 36 },
  tStopPast: { opacity: 0.85 },
  tIconPast: {
    zIndex: 2,
    width: 54,
    height: 54,
    borderRadius: DriverRadii.lg,
    backgroundColor: DriverColors.surface,
    borderWidth: 2,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tIconActive: {
    zIndex: 2,
    width: 54,
    height: 54,
    borderRadius: DriverRadii.lg,
    backgroundColor: DriverColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: DriverColors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 12,
    elevation: 8,
  },
  tIconFuture: {
    zIndex: 2,
    width: 54,
    height: 54,
    borderRadius: DriverRadii.lg,
    backgroundColor: DriverColors.surface,
    borderWidth: 2,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tBody: { flex: 1, paddingTop: 4 },
  tPastMeta: {
    color: DriverColors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  tPastTitle: { color: DriverColors.text, fontSize: 22, fontWeight: '800' },
  tFutMeta: {
    color: DriverColors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  tFutTitle: { color: '#cbd5e1', fontSize: 22, fontWeight: '800' },
  miniBadge: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: DriverRadii.md,
    backgroundColor: DriverColors.white5,
  },
  miniBadgeText: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
  miniBadgeMuted: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: DriverRadii.md,
    backgroundColor: DriverColors.white5,
  },
  miniBadgeTextMuted: { color: DriverColors.textMuted, fontSize: 13 },
  tCardActive: {
    flex: 1,
    padding: 20,
    borderRadius: DriverRadii.sheet,
    backgroundColor: DriverColors.bgElevated,
    borderWidth: 1,
    borderColor: DriverColors.borderStrong,
  },
  tCardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  tNextLabel: {
    color: DriverColors.accent,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  tNextTitle: { color: DriverColors.text, fontSize: 26, fontWeight: '900' },
  onTimeBadge: {
    backgroundColor: DriverColors.tertiaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: DriverRadii.sm,
  },
  onTimeText: { color: DriverColors.accent, fontSize: 11, fontWeight: '900' },
  statGrid: { flexDirection: 'row', gap: 12, marginTop: 18 },
  statCell: {
    flex: 1,
    padding: 14,
    borderRadius: DriverRadii.xl,
    backgroundColor: DriverColors.white5,
    borderWidth: 1,
    borderColor: DriverColors.border,
  },
  statLabel: {
    color: DriverColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  statValue: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  statNum: { color: DriverColors.accent, fontSize: 24, fontWeight: '900' },
  statNumWhite: { color: DriverColors.text, fontSize: 24, fontWeight: '900' },
  statUnit: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
  mapPreview: {
    borderRadius: DriverRadii.xl,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: DriverColors.border,
  },
  mapPreviewInner: {
    minHeight: 140,
    backgroundColor: '#0c1f3d',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  mapPreviewBadges: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' },
  mpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: DriverRadii.pill,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: DriverColors.border,
  },
  mpBadgeTxt: { color: DriverColors.accent, fontSize: 11, fontWeight: '800' },
  quickRow: { flexDirection: 'row', gap: 12, marginBottom: 16, justifyContent: 'center' },
  quickBtn: {
    width: 56,
    height: 56,
    borderRadius: DriverRadii.lg,
    backgroundColor: DriverColors.surface,
    borderWidth: 1,
    borderColor: DriverColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0c1f3d',
    borderRadius: DriverRadii.sheet,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: DriverColors.border,
    gap: 12,
  },
  ctaMini: {
    color: DriverColors.accent,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  ctaText: { color: DriverColors.text, fontSize: 17, fontWeight: '900', marginTop: 4 },
  ctaArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: DriverColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
