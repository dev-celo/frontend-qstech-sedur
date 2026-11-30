import { useQuery } from '@tanstack/react-query';
import { api, type Sistema } from '@/services/api';

export function useLoginStatus(sistema: Sistema) {
  return useQuery({
    queryKey: [`${sistema}-login-status`],
    queryFn: () => api.verificarLogin(sistema),
    refetchInterval: 60_000,
  });
}
