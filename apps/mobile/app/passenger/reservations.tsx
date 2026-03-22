import React from 'react';
import { SafeAreaView, View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useBookingStore, LocalReservation } from '../../src/store/booking.store';
import { Colors } from '../../src/constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../../src/theme/tokens';

function formatRemaining(departureTime: string) {
  const diffMs = new Date(departureTime).getTime() - Date.now();
  if (diffMs <= 0) return 'Sefer basladi / gecti';
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days} gun ${hours} saat`;
  if (hours > 0) return `${hours} saat ${minutes} dk`;
  return `${minutes} dk`;
}

function ReservationCard({ item }: { item: LocalReservation }) {
  const departureDate = new Date(item.trip.departureTime);
  const departureLabel = departureDate.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.routeText}>
          {item.trip.route.startCity} → {item.trip.route.endCity}
        </Text>
        <Text style={styles.price}>₺{item.trip.price}</Text>
      </View>

      <View style={styles.row}>
        <MaterialIcons name="schedule" size={16} color={Colors.textSecondary} />
        <Text style={styles.rowText}>Kalkis: {departureLabel}</Text>
      </View>
      <View style={styles.row}>
        <MaterialIcons name="event-seat" size={16} color={Colors.textSecondary} />
        <Text style={styles.rowText}>Koltuk: {item.seatNumber}</Text>
      </View>
      <View style={styles.row}>
        <MaterialIcons name="place" size={16} color={Colors.textSecondary} />
        <Text style={styles.rowText}>Binis noktasi: {item.pickupPoint.name}</Text>
      </View>
      <View style={styles.row}>
        <MaterialIcons name="payments" size={16} color={Colors.textSecondary} />
        <Text style={styles.rowText}>
          Odeme: {item.paymentMethod === 'cash' ? 'Nakit' : 'Havale / EFT'}
        </Text>
      </View>

      <View style={styles.remainingBox}>
        <Text style={styles.remainingLabel}>Sefere kalan sure</Text>
        <Text style={styles.remainingValue}>{formatRemaining(item.trip.departureTime)}</Text>
      </View>
    </View>
  );
}

export default function ReservationsScreen() {
  const router = useRouter();
  const reservations = useBookingStore((s) => s.reservations);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>YOLCULUKLARIM</Text>
        <Text style={styles.title}>Rezervasyonlarim</Text>
      </View>

      <FlatList
        data={reservations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <MaterialIcons name="luggage" size={26} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Henuz rezervasyon yok</Text>
            <Text style={styles.emptyText}>Yeni bir sefer secerek rezervasyon olusturabilirsin.</Text>
            <TouchableOpacity style={styles.searchButton} onPress={() => router.push('/passenger/search')}>
              <Text style={styles.searchButtonText}>Sefer Ara</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => <ReservationCard item={item} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: Spacing.lg },
  header: { paddingTop: Spacing.sm, paddingBottom: Spacing.md },
  label: { fontSize: FontSize.xs, color: Colors.textSecondary, letterSpacing: 1.2, marginBottom: 4 },
  title: { fontSize: FontSize.xl + 2, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  listContent: { paddingBottom: Spacing.xl, gap: Spacing.sm + 2 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md + 2,
    gap: Spacing.xs + 2,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  routeText: { color: Colors.primary, fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  price: { color: Colors.primary, fontSize: FontSize.lg, fontWeight: FontWeight.extrabold },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  rowText: { color: Colors.textPrimary, fontSize: FontSize.sm + 1 },
  remainingBox: {
    marginTop: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: Spacing.sm + 2,
  },
  remainingLabel: { color: '#166534', fontSize: FontSize.xs, marginBottom: 2, letterSpacing: 0.5 },
  remainingValue: { color: '#166534', fontSize: FontSize.md + 1, fontWeight: FontWeight.bold },
  emptyBox: {
    marginTop: Spacing.xxl,
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: { marginTop: Spacing.sm, fontSize: FontSize.lg, color: Colors.textPrimary, fontWeight: FontWeight.bold },
  emptyText: { marginTop: 4, color: Colors.textSecondary, textAlign: 'center' },
  searchButton: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
  },
  searchButtonText: { color: '#fff', fontWeight: FontWeight.bold },
});
