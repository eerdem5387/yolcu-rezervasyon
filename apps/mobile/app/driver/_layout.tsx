import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

/**
 * Şoför akışı: koyu tema + sistem durum çubuğu
 */
export default function DriverLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
    </>
  );
}
