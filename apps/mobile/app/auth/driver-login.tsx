import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserRole } from '@yolcu/types';
import { api } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/auth.store';
import { FontSize, FontWeight, Spacing } from '../../src/theme/tokens';
import { DriverColors, DriverRadii } from '../../src/theme/driverUi';

export default function DriverLoginScreen() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Eksik bilgi', 'E-posta ve şifre girin.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });
      const payload = res.data?.data;
      const user = payload?.user;
      const token = payload?.token;
      if (!user || !token) {
        Alert.alert('Giriş', 'Sunucu yanıtı geçersiz.');
        return;
      }
      if (user.role !== UserRole.DRIVER) {
        Alert.alert('Yetki', 'Bu giriş yalnızca şoför hesapları içindir.');
        return;
      }
      setAuth(user, token);
      router.replace('/driver/navigation');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      Alert.alert('Giriş başarısız', typeof msg === 'string' ? msg : 'Bilgilerinizi kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={DriverColors.text} />
        </TouchableOpacity>

        <View style={styles.brandRow}>
          <MaterialIcons name="local-shipping" size={32} color={DriverColors.accent} />
          <Text style={styles.brand}>ROUTEMASTER</Text>
        </View>

        <Text style={styles.label}>ŞOFÖR</Text>
        <Text style={styles.title}>Giriş yap</Text>
        <Text style={styles.hint}>
          Davet e-postasındaki bağlantı ile hesabınızı kurduysanız, aynı e-posta ve belirlediğiniz şifre ile
          giriş yapın.
        </Text>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>E-posta</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            placeholder="ornek@firma.com"
            placeholderTextColor={DriverColors.textMuted}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Şifre</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={DriverColors.textMuted}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={DriverColors.onAccent} />
          ) : (
            <Text style={styles.buttonText}>Giriş yap</Text>
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DriverColors.bg },
  container: { flex: 1, padding: Spacing.xl },
  back: { width: 44, height: 44, justifyContent: 'center', marginBottom: Spacing.sm },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.xl,
  },
  brand: {
    color: DriverColors.text,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  label: {
    fontSize: FontSize.xs,
    color: DriverColors.accent,
    letterSpacing: 2,
    marginBottom: 6,
    fontWeight: '900',
  },
  title: { fontSize: FontSize.xxl, fontWeight: FontWeight.extrabold, color: DriverColors.text },
  hint: {
    fontSize: FontSize.sm + 1,
    color: DriverColors.textSecondary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
    lineHeight: 22,
  },
  field: { marginBottom: Spacing.md },
  fieldLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: DriverColors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: DriverColors.surface,
    borderWidth: 1,
    borderColor: DriverColors.border,
    borderRadius: DriverRadii.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md + 2,
    fontSize: FontSize.md + 1,
    color: DriverColors.text,
  },
  button: {
    marginTop: Spacing.lg,
    backgroundColor: DriverColors.accent,
    borderRadius: DriverRadii.xl,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: DriverColors.onAccent, fontSize: FontSize.lg, fontWeight: '900' },
});
