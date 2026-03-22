import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../../theme/tokens';

export default function SearchScreen() {
  const router = useRouter();
  const [startCity, setStartCity] = useState('Trabzon');
  const [endCity, setEndCity] = useState('Rize');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });

  const swapCities = () => {
    setStartCity(endCity);
    setEndCity(startCity);
  };

  const handleSearch = () => {
    router.push({
      pathname: '/passenger/trips',
      params: { startCity, endCity, date },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.logoWrap}>
          <MaterialIcons name="directions-bus" size={20} color={Colors.primary} />
          <Text style={styles.logo}>RouteMaster</Text>
        </View>
        <TouchableOpacity
          style={styles.myReservationsButton}
          onPress={() => router.push('/passenger/reservations')}
        >
          <MaterialIcons name="receipt-long" size={16} color={Colors.primary} />
          <Text style={styles.myReservationsText}>Rezervasyonlarim</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Nereye</Text>
        <Text style={styles.heroTitleMuted}>gitmek istersin?</Text>
      </View>

      <View style={styles.searchCard}>
        <View style={styles.inputGroup}>
          <MaterialIcons name="location-on" size={16} color={Colors.textMuted} style={styles.icon} />
          <TextInput
            style={styles.inputInline}
            value={startCity}
            onChangeText={setStartCity}
            placeholder="Nereden"
            placeholderTextColor={Colors.textMuted}
          />
        </View>

        <View style={styles.inputGroup}>
          <MaterialIcons name="location-on" size={16} color={Colors.textMuted} style={styles.icon} />
          <TextInput
            style={styles.inputInline}
            value={endCity}
            onChangeText={setEndCity}
            placeholder="Nereye"
            placeholderTextColor={Colors.textMuted}
          />
        </View>

        <View style={styles.inputGroup}>
          <MaterialIcons name="calendar-month" size={16} color={Colors.textMuted} style={styles.icon} />
          <TextInput
            style={styles.inputInline}
            value={date}
            onChangeText={setDate}
            placeholder="Tarih"
            placeholderTextColor={Colors.textMuted}
          />
        </View>

        <TouchableOpacity style={styles.searchButtonFull} onPress={handleSearch}>
          <Text style={styles.searchButtonText}>Sefer Ara →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
    paddingBottom: Spacing.sm,
  },
  logo: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.extrabold,
    color: Colors.primary,
  },
  logoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  myReservationsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8EEF6',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
  },
  myReservationsText: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.xs + 1,
  },
  hero: {
    paddingHorizontal: Spacing.xl,
    marginTop: 10,
    marginBottom: 18,
  },
  heroTitle: {
    fontSize: FontSize.hero,
    lineHeight: 46,
    fontWeight: FontWeight.extrabold,
    color: Colors.primary,
  },
  heroTitleMuted: {
    fontSize: FontSize.hero,
    lineHeight: 46,
    fontWeight: FontWeight.extrabold,
    color: '#9CA3AF',
  },
  searchCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: '#ECEDEE',
    borderRadius: Radius.lg,
    padding: Spacing.sm + 2,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  inputInline: {
    flex: 1,
    paddingVertical: Spacing.md + 2,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
  },
  searchButtonFull: {
    backgroundColor: '#06204A',
    borderRadius: Radius.md,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: 4,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.lg,
    fontWeight: FontWeight.extrabold,
  },
});
