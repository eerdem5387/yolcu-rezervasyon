import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors } from '../src/constants/colors';
import { FontSize, FontWeight, Radius, Spacing } from '../src/theme/tokens';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <MaterialIcons name="directions-bus" size={36} color={Colors.primary} />
        <Text style={styles.title}>RouteMaster</Text>
        <Text style={styles.sub}>Şehirler arası yolculuk</Text>
      </View>

      <View style={styles.cards}>
        <TouchableOpacity style={styles.card} onPress={() => router.push('/passenger/search')} activeOpacity={0.85}>
          <MaterialIcons name="person" size={28} color={Colors.primary} />
          <Text style={styles.cardTitle}>Yolcu olarak devam et</Text>
          <Text style={styles.cardDesc}>Sefer ara, koltuk ve biniş noktası seç</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => router.push('/auth/driver-login')} activeOpacity={0.85}>
          <MaterialIcons name="badge" size={28} color={Colors.primary} />
          <Text style={styles.cardTitle}>Şoför girişi</Text>
          <Text style={styles.cardDesc}>E-posta ve şifre ile giriş (davet sonrası)</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: Spacing.xl },
  header: { alignItems: 'center', marginTop: Spacing.xxl, marginBottom: Spacing.xxl },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: Colors.primary, marginTop: Spacing.sm },
  sub: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 4 },
  cards: { gap: Spacing.md },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg + 2,
    gap: Spacing.xs,
  },
  cardTitle: { fontSize: FontSize.lg + 1, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  cardDesc: { fontSize: FontSize.sm + 1, color: Colors.textSecondary },
});
