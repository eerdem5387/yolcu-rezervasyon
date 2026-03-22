import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/auth.store';
import { UserRole } from '@yolcu/types';
import { api } from '../../src/lib/api';
import { DriverAppHeader } from '../../src/components/driver/DriverAppHeader';
import { DriverBottomNav } from '../../src/components/driver/DriverBottomNav';
import { DriverColors, DriverRadii } from '../../src/theme/driverUi';
import { useDriverDashboard } from '../../src/hooks/useDriverDashboard';

type Msg = { id: string; from: 'admin' | 'driver'; text: string; time: string };

export default function DriverMessagesScreen() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  const [text, setText] = useState('');
  const { data: dash } = useDriverDashboard();
  const trip = dash?.trip;
  const statusLabel = !trip ? 'SEFER YOK' : trip.status === 'IN_PROGRESS' ? 'SEFERDE' : 'PLANLI';

  const { data, isLoading } = useQuery({
    queryKey: ['driver-messages'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: Msg[] }>('/driver/messages');
      return res.data.data;
    },
    enabled: Boolean(token && role === UserRole.DRIVER),
  });

  const sendMut = useMutation({
    mutationFn: async (body: string) => {
      await api.post('/driver/messages', { text: body });
    },
    onSuccess: () => {
      setText('');
      queryClient.invalidateQueries({ queryKey: ['driver-messages'] });
    },
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <DriverAppHeader
        statusLabel={statusLabel}
        statusPulse={Boolean(trip && trip.status === 'IN_PROGRESS')}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={DriverColors.accent} size="large" />
          </View>
        ) : (
          <FlatList
            data={data ?? []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.bubble,
                  item.from === 'admin' ? styles.bubbleAdmin : styles.bubbleDriver,
                ]}
              >
                <Text style={styles.bubbleMeta}>
                  {item.from === 'admin' ? 'Operasyon' : 'Siz'} · {item.time}
                </Text>
                <Text style={styles.bubbleText}>{item.text}</Text>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.empty}>Henüz mesaj yok. Operasyon size buradan ulaşır.</Text>
            }
          />
        )}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Mesaj yazın…"
            placeholderTextColor={DriverColors.textMuted}
            value={text}
            onChangeText={setText}
            multiline
          />
          <TouchableOpacity
            style={styles.send}
            onPress={() => text.trim() && sendMut.mutate(text.trim())}
            disabled={sendMut.isPending || !text.trim()}
          >
            {sendMut.isPending ? (
              <ActivityIndicator color={DriverColors.onAccent} />
            ) : (
              <Text style={styles.sendText}>Gönder</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <DriverBottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DriverColors.bg },
  flex: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, paddingBottom: 12, flexGrow: 1 },
  bubble: {
    borderRadius: DriverRadii.lg,
    padding: 14,
    marginBottom: 10,
    maxWidth: '92%',
    borderWidth: 1,
  },
  bubbleAdmin: {
    alignSelf: 'flex-start',
    backgroundColor: DriverColors.surface,
    borderColor: DriverColors.border,
  },
  bubbleDriver: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(46, 204, 113, 0.18)',
    borderColor: 'rgba(107, 254, 156, 0.35)',
  },
  bubbleMeta: { color: DriverColors.textSecondary, fontSize: 11, marginBottom: 6, fontWeight: '700' },
  bubbleText: { color: DriverColors.text, fontSize: 15, lineHeight: 22 },
  empty: {
    color: DriverColors.textMuted,
    textAlign: 'center',
    marginTop: 48,
    paddingHorizontal: 24,
    fontSize: 14,
  },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DriverColors.border,
    alignItems: 'flex-end',
    backgroundColor: DriverColors.bgElevated,
  },
  input: {
    flex: 1,
    backgroundColor: DriverColors.surface,
    borderRadius: DriverRadii.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: DriverColors.text,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: DriverColors.border,
    fontSize: 15,
  },
  send: {
    backgroundColor: DriverColors.accent,
    borderRadius: DriverRadii.lg,
    paddingHorizontal: 18,
    paddingVertical: 14,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: DriverColors.onAccent, fontWeight: '900', fontSize: 14 },
});
