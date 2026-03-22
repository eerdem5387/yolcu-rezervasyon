/**
 * SeatPickerScreen
 *
 * Fetches live seat availability for the selected trip, renders SeatPicker,
 * and navigates to StopPicker once a seat is confirmed.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useBookingStore } from '../../store/booking.store';
import SeatPicker from '../../components/SeatPicker/SeatPicker';
import { VehicleType, SeatMap } from '@yolcu/types';
import { Colors } from '../../constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../../theme/tokens';

export default function SeatPickerScreen() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { setSeat } = useBookingStore();
  const [localSeat, setLocalSeat] = useState<number | null>(null);

  const { data, isLoading, isError } = useQuery<SeatMap>({
    queryKey: ['trip-seats', tripId],
    queryFn: async () => {
      const res = await api.get(`/trips/${tripId}/seats`);
      return res.data.data as SeatMap;
    },
    enabled: !!tripId,
    staleTime: 30_000,
  });

  const handleSeatPress = (seatNumber: number) => {
    setLocalSeat(seatNumber === localSeat ? null : seatNumber);
  };

  const handleConfirm = () => {
    if (!localSeat) {
      Alert.alert('Koltuk Seçin', 'Lütfen bir koltuk seçiniz.');
      return;
    }
    setSeat(localSeat);
    router.push({
      pathname: '/passenger/stop-picker',
      params: { tripId },
    });
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Koltuklar yükleniyor...</Text>
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Koltuk bilgisi alınamadı.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Koltuk Seç</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={{ flex: 1 }}>
        <SeatPicker
          vehicleType={data.vehicleType ?? VehicleType.SPRINTER_15}
          seats={data.seats}
          selectedSeat={localSeat}
          onSelectSeat={handleSeatPress}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.summaryTitle}>Rezervasyon Detaylari</Text>
        <Text style={styles.summaryHint}>Sonraki adimda binis noktasi secilecektir.</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Secilen Koltuk</Text>
          <Text style={styles.summaryValue}>{localSeat ? `${localSeat}` : '-'}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Bilet Tutari</Text>
          <Text style={styles.summaryValue}>₺120</Text>
        </View>
        <TouchableOpacity
          style={[styles.confirmButton, !localSeat && styles.confirmButtonDisabled]}
          onPress={handleConfirm}
          disabled={!localSeat}
        >
          <Text style={styles.confirmButtonText}>
            {localSeat ? `Koltuk ${localSeat} — Devam Et →` : 'Koltuk Seçin'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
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
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  errorText: {
    color: Colors.error,
    fontSize: 15,
  },
  footer: {
    padding: Spacing.lg,
    backgroundColor: Colors.primary,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    borderTopLeftRadius: Radius.lg + 2,
    borderTopRightRadius: Radius.lg + 2,
  },
  summaryTitle: {
    color: '#fff',
    fontWeight: FontWeight.bold,
    fontSize: FontSize.lg,
    marginBottom: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs + 2,
  },
  summaryHint: {
    color: '#c8d2e4',
    fontSize: FontSize.sm,
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    color: '#c8d2e4',
    fontSize: FontSize.sm + 1,
  },
  summaryValue: {
    color: '#fff',
    fontWeight: FontWeight.bold,
  },
  confirmButton: {
    backgroundColor: '#2ECC71',
    borderRadius: Radius.md + 2,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.xs + 2,
  },
  confirmButtonDisabled: {
    backgroundColor: Colors.border,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
});
