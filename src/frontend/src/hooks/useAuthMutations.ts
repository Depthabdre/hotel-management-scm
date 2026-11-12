import { useMutation } from '@tanstack/react-query';
import { loginFn, logoutFn, forgotPasswordFn, resetPasswordFn, changePasswordFn, verifyResetOtpFn } from '@/lib/api/auth.api';
import { useAuthStore } from '@/store/auth.store';
import { LoginRequest, LoginResponse, ForgotPasswordPayload, ResetPasswordPayload, ChangePasswordPayload, ChangePasswordResponse, AuthActionResponse, VerifyResetOtpPayload, VerifyResetOtpResponse } from '@/types/auth';
import { HmsError } from '@/types/error';
import Cookies from 'js-cookie';
import { APP_CONSTANTS } from '@/lib/config/constants';

export const useLoginMutation = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation<LoginResponse, HmsError, LoginRequest>({
    mutationFn: (credentials) => loginFn(credentials),
    onSuccess: (response) => {
      const { accessToken, refreshToken, user } = response.data;

      setAuth(accessToken, refreshToken, user);

      Cookies.set(APP_CONSTANTS.AUTH_COOKIE_KEY, accessToken, {
        expires: 7,
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
    },
  });
};

export const useLogoutMutation = () => {
  const logout = useAuthStore((state) => state.logout);

  return useMutation<unknown, HmsError, string>({
    mutationFn: (refreshToken) => logoutFn(refreshToken),
    onSuccess: () => {
      logout();
      Cookies.remove(APP_CONSTANTS.AUTH_COOKIE_KEY, { path: '/' });
    },
    onError: () => {
      logout();
      Cookies.remove(APP_CONSTANTS.AUTH_COOKIE_KEY, { path: '/' });
    },
  });
};

export const useForgotPasswordMutation = () => {
  return useMutation<AuthActionResponse, HmsError, ForgotPasswordPayload>({
    mutationFn: (payload) => forgotPasswordFn(payload),
  });
};

export const useResetPasswordMutation = () => {
  return useMutation<AuthActionResponse, HmsError, ResetPasswordPayload>({
    mutationFn: (payload) => resetPasswordFn(payload),
  });
};

export const useChangePasswordMutation = () => {
  const updateTokens = useAuthStore((state) => state.updateTokens);

  return useMutation<ChangePasswordResponse, HmsError, ChangePasswordPayload>({
    mutationFn: (payload) => changePasswordFn(payload) as Promise<ChangePasswordResponse>,
    onSuccess: (response) => {
      const { accessToken, refreshToken } = response.data;
      updateTokens(accessToken, refreshToken);
      Cookies.set(APP_CONSTANTS.AUTH_COOKIE_KEY, accessToken, {
        expires: 7,
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
    },
  });
};

export const useVerifyResetOtpMutation = () => {
  return useMutation<VerifyResetOtpResponse, HmsError, VerifyResetOtpPayload>({
    mutationFn: (payload) => verifyResetOtpFn(payload),
  });
};