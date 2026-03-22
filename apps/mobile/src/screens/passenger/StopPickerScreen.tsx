/**
 * StopPickerScreen
 *
 * Shows route stops on a map (react-native-maps).
 * Passenger taps a stop marker to select their pickup point.
 * A bottom sheet lists all stops for easy tap-based selection.
 * Confirms and navigates to booking summary / payment.
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import MapView, { Marker, Polyline, Region, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useBookingStore } from '../../store/booking.store';
import { Stop, Trip } from '@yolcu/types';
import { Colors } from '../../constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../../theme/tokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// ── Helpers ────────────────────────────────────────────────────────────────────

function midpoint(stops: Stop[]): Region {
  const lats = stops.map((s) => s.latitude);
  const lngs = stops.map((s) => s.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(maxLat - minLat, 0.05) * 1.4,
    longitudeDelta: Math.max(maxLng - minLng, 0.05) * 1.4,
  };
}

// ── Stop List Row ──────────────────────────────────────────────────────────────

interface StopRowProps {
  stop: Stop;
  isSelected: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSelect: (stop: Stop) => void;
}

function StopRow({ stop, isSelected, isFirst, isLast, onSelect }: StopRowProps) {
  const dotColor = isFirst
    ? Colors.primary
    : isLast
    ? Colors.error
    : Colors.textSecondary;

  return (
    <TouchableOpacity
      style={[styles.stopRow, isSelected && styles.stopRowSelected]}
      onPress={() => onSelect(stop)}
      activeOpacity={0.7}
    >
      <View style={styles.stopIndicator}>
        <View style={[styles.stopDot, { backgroundColor: isSelected ? Colors.accent : dotColor }]} />
        {!isLast && <View style={styles.stopLine} />}
      </View>

      <View style={styles.stopInfo}>
        <Text style={[styles.stopName, isSelected && styles.stopNameSelected]}>
          {stop.name}
        </Text>
        {isFirst && <Text style={styles.stopBadge}>Kalkış</Text>}
        {isLast && <Text style={[styles.stopBadge, styles.badgeDest]}>Varış</Text>}
      </View>

      {isSelected && (
        <View style={styles.selectedCheck}>
          <Text style={styles.checkMark}>✓</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────

export default function StopPickerScreen() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { setStop, selectedSeat } = useBookingStore();
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const mapRef = useRef<MapView>(null);

  const { data: trip, isLoading } = useQuery<Trip>({
    queryKey: ['trip', tripId],
    queryFn: async () => {
      const res = await api.get(`/trips/${tripId}`);
      return res.data.data as Trip;
    },
    enabled: !!tripId,
  });

  const stops: Stop[] = trip?.route?.stops ?? [];

  const handleMarkerPress = useCallback(
    (stop: Stop) => {
      setSelectedStop(stop);
      mapRef.current?.animateToRegion(
        {
          latitude: stop.latitude,
          longitude: stop.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        400
      );
    },
    []
  );

  const handleStopListPress = useCallback(
    (stop: Stop) => {
      setSelectedStop(stop);
      mapRef.current?.animateToRegion(
        {
          latitude: stop.latitude,
          longitude: stop.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        400
      );
    },
    []
  );

  const handleConfirm = () => {
    if (!selectedStop) {
      Alert.alert('Durak Seçin', 'Lütfen biniş noktanızı seçiniz.');
      return;
    }
    setStop(selectedStop);
    router.push({
      pathname: '/passenger/booking-summary',
      params: { tripId },
    });
  };

  const initialRegion = stops.length > 0 ? midpoint(stops) : undefined;

  return (
    <SafeAreaView style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.screenTitle}>Biniş Noktası</Text>
          {selectedSeat && (
            <Text style={styles.screenSub}>Koltuk {selectedSeat} · Nereden biniyorsunuz?</Text>
          )}
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        {isLoading || !initialRegion ? (
          <View style={styles.mapPlaceholder}>
            <Text style={styles.mapPlaceholderText}>Harita yükleniyor...</Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFillObject}
            provider={PROVIDER_GOOGLE}
            initialRegion={initialRegion}
            showsUserLocation
            showsCompass
          >
            {/* Route polyline */}
            <Polyline
              coordinates={stops.map((s) => ({
                latitude: s.latitude,
                longitude: s.longitude,
              }))}
              strokeColor={Colors.primary}
              strokeWidth={3}
              lineDashPattern={[8, 4]}
            />

            {/* Stop markers */}
            {stops.map((stop, index) => {
              const isSelected = selectedStop?.id === stop.id;
              const isFirst = index === 0;
              const isLast = index === stops.length - 1;

              return (
                <Marker
                  key={stop.id}
                  coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
                  onPress={() => handleMarkerPress(stop)}
                  zIndex={isSelected ? 10 : 1}
                >
                  <View
                    style={[
                      styles.markerContainer,
                      isSelected && styles.markerSelected,
                      isFirst && styles.markerFirst,
                      isLast && styles.markerLast,
                    ]}
                  >
                    <Text style={styles.markerText}>
                      {isFirst ? '🚌' : isLast ? '🏁' : stop.order.toString()}
                    </Text>
                  </View>
                  {isSelected && (
                    <View style={styles.markerLabel}>
                      <Text style={styles.markerLabelText} numberOfLines={1}>
                        {stop.name}
                      </Text>
                    </View>
                  )}
                </Marker>
              );
            })}
          </MapView>
        )}
      </View>

      {/* Bottom sheet — stop list */}
      <View style={styles.bottomSheet}>
        <View style={styles.bottomSheetHandle} />

        <Text style={styles.bottomSheetTitle}>
          {trip?.route
            ? `${trip.route.startCity} → ${trip.route.endCity}`
            : 'Güzergah Durakları'}
        </Text>

        <FlatList
          data={stops}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <StopRow
              stop={item}
              isSelected={selectedStop?.id === item.id}
              isFirst={index === 0}
              isLast={index === stops.length - 1}
              onSelect={handleStopListPress}
            />
          )}
          style={styles.stopList}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 8 }}
        />

        <View style={styles.pickupCard}>
          <View style={styles.pickupHeader}>
            <Text style={styles.pickupTitle}>Binis Noktasi</Text>
            <Text style={styles.pickupSub}>
              {selectedStop ? selectedStop.name : 'Lutfen bir durak secin'}
            </Text>
          </View>
          <Text style={styles.pickupDesc}>Platform bilgisi ve detayli adres sonraki adimda gosterilecektir.</Text>
        </View>

        <TouchableOpacity
          style={[styles.confirmButton, !selectedStop && styles.confirmButtonDisabled]}
          onPress={handleConfirm}
          disabled={!selectedStop}
        >
          <Text style={styles.confirmButtonText}>
            {selectedStop ? `"${selectedStop.name}" — Binis Noktasini Sec →` : 'Durak Secin'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: FontSize.xl + 2,
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  screenTitle: {
    fontSize: FontSize.lg + 1,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  screenSub: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 1,
  },
  mapContainer: {
    height: SCREEN_HEIGHT * 0.38,
    backgroundColor: '#E2E8F0',
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPlaceholderText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  // Markers
  markerContainer: {
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: Radius.xl,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
    width: 44,
    height: 44,
    borderRadius: Radius.xxl - 2,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  markerFirst: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  markerLast: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  markerText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.surface,
  },
  markerLabel: {
    backgroundColor: Colors.darkBackground,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 4,
    maxWidth: 120,
    alignSelf: 'center',
  },
  markerLabelText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  // Bottom sheet
  bottomSheet: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 0 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: Radius.sm / 4,
    alignSelf: 'center',
    marginBottom: 12,
  },
  bottomSheetTitle: {
    fontSize: FontSize.md + 1,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  pickupCard: {
    marginTop: 8,
    marginBottom: 8,
    borderRadius: Radius.md + 2,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  pickupHeader: {
    marginBottom: 4,
  },
  pickupTitle: {
    color: Colors.primary,
    fontSize: FontSize.sm + 1,
    fontWeight: FontWeight.extrabold,
    letterSpacing: 0.6,
  },
  pickupSub: {
    marginTop: 2,
    color: Colors.textPrimary,
    fontSize: FontSize.md + 1,
    fontWeight: FontWeight.bold,
  },
  pickupDesc: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  stopList: {
    flex: 1,
  },
  // Stop rows
  stopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: Radius.sm + 2,
    marginBottom: 2,
  },
  stopRowSelected: {
    backgroundColor: `${Colors.accent}20`,
  },
  stopIndicator: {
    width: 24,
    alignItems: 'center',
    marginRight: 12,
  },
  stopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 3,
  },
  stopLine: {
    width: 2,
    height: 28,
    backgroundColor: Colors.border,
    marginTop: 2,
  },
  stopInfo: {
    flex: 1,
  },
  stopName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  stopNameSelected: {
    color: Colors.accent,
  },
  stopBadge: {
    fontSize: FontSize.xs - 1,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  badgeDest: {
    color: Colors.error,
  },
  selectedCheck: {
    width: 24,
    height: 24,
    borderRadius: Radius.pill,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: '#FFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  // Confirm
  confirmButton: {
    backgroundColor: '#2ECC71',
    borderRadius: Radius.md + 2,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  confirmButtonDisabled: {
    backgroundColor: Colors.border,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.md + 1,
    fontWeight: FontWeight.bold,
  },
});
