import { useMutation } from '@tanstack/react-query';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import type { LoginFormData, RegisterFormData, ForgotPasswordFormData, ResetPasswordFormData } from '@/schemas/auth';

export const useLogin = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: (data: LoginFormData) => authService.login(data),
    onSuccess: async (response) => {
      await setAuth(response.user, response.token);
    },
  });
};

export const useRegister = () => {
  return useMutation({
    mutationFn: (data: RegisterFormData) => authService.register(data),
  });
};

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: (data: ForgotPasswordFormData) => authService.forgotPassword(data),
  });
};

export const useResetPassword = () => {
  return useMutation({
    mutationFn: (data: ResetPasswordFormData) => authService.resetPassword(data),
  });
};

export const useValidateResetToken = () => {
  return useMutation({
    mutationFn: (token: string) => authService.validateResetToken(token),
  });
};

export const useActivateAccount = () => {
  return useMutation({
    mutationFn: (token: string) => authService.activateAccount(token),
  });
};

export const useResendVerificationEmail = () => {
  return useMutation({
    mutationFn: (email: string) => authService.resendVerificationEmail(email),
  });
};
