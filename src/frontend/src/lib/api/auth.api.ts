import { api } from './axios.instance';
import { LoginRequest, LoginResponse, ForgotPasswordPayload, ResetPasswordPayload, ChangePasswordPayload, AuthActionResponse, VerifyResetOtpPayload, VerifyResetOtpResponse } from '@/types/auth';

export const loginFn = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>('/api/v1/auth/login', credentials);
  return response.data;
};

export const logoutFn = async (refreshToken: string) => {
  const response = await api.post('/api/v1/auth/logout', { refreshToken });
  return response.data;
};

export const getMeFn = async () => {
  const response = await api.get('/api/v1/auth/me');
  return response.data;
};

export const forgotPasswordFn = async (payload: ForgotPasswordPayload): Promise<AuthActionResponse> => {
  const response = await api.post<AuthActionResponse>('/api/v1/auth/forgot-password', payload);
  return response.data;
};

export const resetPasswordFn = async (payload: ResetPasswordPayload): Promise<AuthActionResponse> => {
  const response = await api.post<AuthActionResponse>('/api/v1/auth/reset-password', payload);
  return response.data;
};

export const verifyResetOtpFn = async (payload: VerifyResetOtpPayload): Promise<VerifyResetOtpResponse> => {
  const response = await api.post<VerifyResetOtpResponse>('/api/v1/auth/verify-reset-otp', payload);
  return response.data;
};

export const changePasswordFn = async (payload: ChangePasswordPayload) => {
  const response = await api.post('/api/v1/auth/change-password', payload);
  return response.data;
};


