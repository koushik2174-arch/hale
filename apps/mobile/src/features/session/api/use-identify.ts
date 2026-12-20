import { IdentifyResponse } from '@hale/contracts';
import { useMutation } from '@tanstack/react-query';
import { request } from '@/shared/lib/http';
import { useSessionStore } from '../model/session-store';

/** Phone number in, session out. No OTP by design (docs/adr/0002). */
export function useIdentify() {
  const signIn = useSessionStore((s) => s.signIn);
  return useMutation({
    mutationFn: (phone: string) =>
      request('/auth/identify', { method: 'POST', body: { phone }, schema: IdentifyResponse }),
    onSuccess: (result) => signIn(result.accessToken, result.user),
  });
}
