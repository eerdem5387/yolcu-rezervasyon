import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, SafeAreaView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../src/lib/api';
import { Colors } from '../../src/constants/colors';
import { Trip } from '@yolcu/types';
import { useBookingStore } from '../../src/store/booking.store';
import { FontSize, FontWeight, Radius, Spacing } from '../../src/theme/tokens';

export default function TripsScreen() {
  const router = useRouter();
  const { startCity, endCity, date } = useLocalSearchParams<{
    startCity: string;
    endCity: string;
    date: string;
  }>();
  const { setTrip } = useBookingStore();

  const { data, isLoading, isError } = useQuery<Trip[]>({
    queryKey: ['trips', startCity, endCity, date],
    queryFn: async () => {
      const res = await api.get('/trips', { params: { startCity, endCity, date } });
      return res.data.data as Trip[];
    },
    enabled: !!startCity && !!endCity && !!date,
  });

  const handleSelectTrip = (trip: Trip) => {
    setTrip(trip);
    router.push({ pathname: '/passenger/seat-picker', params: { tripId: trip.id } });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={Colors.primary} size="large" />
        <Text style={styles.muted}>Seferler yükleniyor...</Text>
      </SafeAreaView>
    );
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.error}>Sefer listesi alınamadı.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.label}>MUSAIT SEFERLER</Text>
      <Text style={styles.title}>
        {startCity} → {endCity}
      </Text>
      <Text style={styles.sub}>{date}</Text>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.muted}>Bu kriterlerde sefer bulunamadı.</Text>}
        renderItem={({ item }) => {
          const departure = new Date(item.departureTime).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          });
          return (
            <TouchableOpacity style={styles.card} onPress={() => handleSelectTrip(item)}>
              <View>
                <Text style={styles.time}>{departure}</Text>
                <Text style={styles.info}>{item.route.startCity} Terminali</Text>
              </View>
              <View style={styles.mid}>
                <Text style={styles.duration}>{item.route.estimatedMinutes} dk</Text>
                <Text style={styles.dotLine}>●────○</Text>
                <Text style={styles.status}>ZAMANINDA</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.time}>VARIS</Text>
                <Text style={styles.info}>{item.route.endCity} Merkez</Text>
              </View>
              <View style={styles.bottomRow}>
                <Text style={styles.price}>₺{item.price}</Text>
                <View style={styles.btn}>
                  <Text style={styles.btnText}>Koltuk Sec</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: Spacing.lg },
  label: { fontSize: FontSize.xs, letterSpacing: 1.2, color: Colors.textSecondary, marginBottom: Spacing.xs },
  title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  sub: { fontSize: FontSize.sm + 1, color: Colors.textSecondary, marginBottom: Spacing.md },
  listContent: { gap: Spacing.sm + 2, paddingBottom: Spacing.xl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md + 2, gap: Spacing.sm },
  time: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.primary },
  info: { color: Colors.textSecondary, fontSize: FontSize.sm },
  mid: { alignItems: 'center' },
  duration: { fontSize: FontSize.xs, color: Colors.textSecondary },
  dotLine: { color: Colors.primary, fontSize: FontSize.sm, letterSpacing: 2 },
  status: { color: Colors.success, fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.primary },
  btn: { backgroundColor: Colors.primary, borderRadius: Radius.md, paddingHorizontal: Spacing.lg + 2, paddingVertical: Spacing.md },
  btnText: { color: '#fff', fontWeight: FontWeight.bold },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  muted: { color: Colors.textSecondary },
  error: { color: Colors.error, fontWeight: '600' },
});
