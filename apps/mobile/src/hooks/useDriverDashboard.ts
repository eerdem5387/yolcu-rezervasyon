import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore } from '../store/auth.store';
import { UserRole } from '@yolcu/types';
import type { DriverDashboardPayload } from '../types/driver-dashboard';

export function useDriverDashboard() {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);

  return useQuery({
    queryKey: ['driver-dashboard'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: DriverDashboardPayload }>('/driver/dashboard');
      return res.data.data;
    },
    enabled: Boolean(token && role === UserRole.DRIVER),
    staleTime: 15_000,
  });
}
