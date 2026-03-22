import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useBookingStore } from '../../src/store/booking.store';
import { Colors } from '../../src/constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../../src/theme/tokens';

export default function BookingSummaryScreen() {
  const router = useRouter();
  const { selectedTrip, selectedSeat, selectedStop } = useBookingStore();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>SON ADIM</Text>
        <Text style={styles.title}>Rezervasyon Ozeti</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <MaterialIcons name="route" size={18} color={Colors.primary} />
          <Text style={styles.line}>
            Sefer: {selectedTrip?.route?.startCity} → {selectedTrip?.route?.endCity}
          </Text>
        </View>
        <View style={styles.row}>
          <MaterialIcons name="event-seat" size={18} color={Colors.primary} />
          <Text style={styles.line}>Koltuk: {selectedSeat ?? '-'}</Text>
        </View>
        <View style={styles.row}>
          <MaterialIcons name="place" size={18} color={Colors.primary} />
          <Text style={styles.line}>Durak: {selectedStop?.name ?? '-'}</Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Toplam</Text>
          <Text style={styles.price}>{selectedTrip?.price ?? '-'} TL</Text>
        </View>
      </View>

      <View style={styles.notice}>
        <MaterialIcons name="info-outline" size={18} color={Colors.textSecondary} />
        <Text style={styles.note}>Bu prototipte odeme adimi sonraki iterasyonda eklenecek.</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/passenger/payment')}
      >
        <Text style={styles.buttonText}>Rezervasyonu Onayla</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: Spacing.lg },
  header: { marginBottom: Spacing.md },
  label: { fontSize: FontSize.xs, color: Colors.textSecondary, letterSpacing: 1.2, marginBottom: 4 },
  title: { fontSize: FontSize.xl + 2, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md + 2,
    gap: Spacing.sm + 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  line: { color: Colors.textPrimary, fontSize: FontSize.md + 1, flex: 1 },
  priceRow: {
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceLabel: { color: Colors.textSecondary, fontSize: FontSize.sm + 1 },
  price: { color: Colors.primary, fontSize: FontSize.xl, fontWeight: FontWeight.extrabold },
  notice: {
    marginTop: Spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  note: { color: Colors.textSecondary, fontSize: FontSize.sm + 1, flex: 1 },
  button: {
    marginTop: 'auto',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: FontSize.lg, fontWeight: FontWeight.extrabold },
});
