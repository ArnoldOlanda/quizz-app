import { useMutation } from '@tanstack/react-query';

import { getGoogleIdToken } from '@/lib/google-signin';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Google sign-in: picks the account on the device, sends the ID token to the
 * API and stores the session like a password login. Resolves to `null` when
 * the user closes the Google picker, which is not an error.
 */
export const useGoogleLogin = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async () => {
      const idToken = await getGoogleIdToken();
      if (!idToken) {
        return null;
      }
      return authService.googleLogin(idToken);
    },
    onSuccess: async (response) => {
      if (response) {
        await setAuth(response.user, response.token);
      }
    },
  });
};
