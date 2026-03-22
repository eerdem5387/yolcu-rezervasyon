import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useBookingStore } from '../../src/store/booking.store';
import { Colors } from '../../src/constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../../src/theme/tokens';

type PaymentMethod = 'cash' | 'transfer';

export default function PaymentScreen() {
  const router = useRouter();
  const { selectedTrip, selectedSeat, selectedStop, addReservation, resetBooking } = useBookingStore();
  const [method, setMethod] = useState<PaymentMethod>('cash');

  const handleComplete = () => {
    if (!selectedTrip || !selectedSeat || !selectedStop) {
      Alert.alert('Eksik bilgi', 'Lutfen once sefer, koltuk ve binis noktasi secin.');
      router.replace('/passenger/search');
      return;
    }

    const reservationId = `RSV-${Date.now().toString().slice(-6)}`;
    addReservation({
      id: reservationId,
      trip: selectedTrip,
      seatNumber: selectedSeat,
      pickupPoint: selectedStop,
      paymentMethod: method,
      createdAt: new Date().toISOString(),
    });

    Alert.alert(
      'Rezervasyon olusturuldu',
      method === 'cash'
        ? 'Odeme durakta nakit olarak alinacak.'
        : 'Havale/EFT odemesi kontrol edilerek rezervasyon aktiflestirilecek.',
      [
        {
          text: 'Tamam',
          onPress: () => {
            resetBooking();
            router.replace('/passenger/reservations');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.label}>ODEME</Text>
      <Text style={styles.title}>Odeme Yontemi Sec</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLine}>
          Sefer: {selectedTrip?.route?.startCity ?? '-'} → {selectedTrip?.route?.endCity ?? '-'}
        </Text>
        <Text style={styles.summaryLine}>Koltuk: {selectedSeat ?? '-'}</Text>
        <Text style={styles.summaryLine}>Durak: {selectedStop?.name ?? '-'}</Text>
        <Text style={styles.summaryPrice}>{selectedTrip?.price ?? '-'} TL</Text>
      </View>

      <TouchableOpacity
        style={[styles.methodCard, method === 'cash' && styles.methodCardActive]}
        onPress={() => setMethod('cash')}
      >
        <MaterialIcons name="payments" size={20} color={Colors.primary} />
        <View style={styles.methodTextWrap}>
          <Text style={styles.methodTitle}>Nakit Odeme</Text>
          <Text style={styles.methodDesc}>Odeme, yolcu alimi sirasinda sofore yapilir.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.methodCard, method === 'transfer' && styles.methodCardActive]}
        onPress={() => setMethod('transfer')}
      >
        <MaterialIcons name="account-balance" size={20} color={Colors.primary} />
        <View style={styles.methodTextWrap}>
          <Text style={styles.methodTitle}>Havale / EFT</Text>
          <Text style={styles.methodDesc}>Online pos yok; IBAN'a manuel transfer yapilir.</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.infoBox}>
        <MaterialIcons name="info-outline" size={18} color={Colors.textSecondary} />
        <Text style={styles.infoText}>
          Bu uygulamada online kart odemesi bulunmuyor. Odeme manuel olarak tamamlanir.
        </Text>
      </View>

      <TouchableOpacity style={styles.completeButton} onPress={handleComplete}>
        <Text style={styles.completeText}>Odemeyi Tamamladim</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  label: {
    fontSize: FontSize.xs,
    letterSpacing: 1.2,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  title: {
    fontSize: FontSize.xl + 2,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: 4,
  },
  summaryLine: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
  },
  summaryPrice: {
    marginTop: Spacing.xs,
    color: Colors.primary,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.extrabold,
  },
  methodCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  methodCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#EEF4FF',
  },
  methodTextWrap: {
    flex: 1,
  },
  methodTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.md + 1,
    fontWeight: FontWeight.bold,
  },
  methodDesc: {
    marginTop: 2,
    color: Colors.textSecondary,
    fontSize: FontSize.sm + 1,
  },
  infoBox: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  infoText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: FontSize.sm + 1,
  },
  completeButton: {
    marginTop: 'auto',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  completeText: {
    color: '#fff',
    fontSize: FontSize.lg,
    fontWeight: FontWeight.extrabold,
  },
});
