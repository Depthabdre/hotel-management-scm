import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { prisma } from '../prisma/client';
import { ApiError } from '../utils/api-error';
import { tokensMatch } from '../utils/token-hash';
import sendEmail from '../providers/email.provider';
import { hashResetToken } from '../utils/reset-token';
import { userService } from '../services/user.service';
import { LoginInput } from '../validators/auth.validators';
import { serializeUser } from '../serializers/user.serializer';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { invalidCredentialsError, invalidTokenError, notFoundError } from '../utils/errors';
import { renderEmail } from '../providers/email-template';

export const authService = {
  async login(input: LoginInput) {
    const user = await userService.findByEmail(input.email);
    if (!user) throw invalidCredentialsError();

    const ok = await bcrypt.compare(input.password, user.password);
    if (!ok) throw invalidCredentialsError();

    if (!user.active) throw new ApiError(403, 'Account is deactivated', 'ACCOUNT_DEACTIVATED');

    const accessToken = signAccessToken({ sub: user.id, role: user.role });
    const refreshToken = signRefreshToken({ sub: user.id, role: user.role });
    await userService.setRefreshToken(user.id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user: serializeUser(user),
    };
  },

  // rotation of access & refresh token
  async refresh(refreshToken: string) {
    let payload;

    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw invalidTokenError();
    }

    const user = await userService.findById(payload.sub);
    if (!user || !user.refreshToken || !user.active) throw invalidTokenError();

    const ok = tokensMatch(refreshToken, user.refreshToken);
    if (!ok) throw invalidTokenError();

    const newRefreshToken = signRefreshToken({ sub: user.id, role: user.role });
    await userService.setRefreshToken(user.id, newRefreshToken);

    const newAccessToken = signAccessToken({
      sub: user.id,
      role: user.role,
    });

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  },

  async changePassword(id: number, currentPassword: string, newPassword: string) {
    const user = await userService.findById(id);
    if (!user) throw notFoundError('User');

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) throw new ApiError(401, 'Current password is incorrect', 'INVALID_CREDENTIALS');

    const password = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
    await prisma.user.update({
      where: { id },
      data: { password, mustChangePassword: false, refreshToken: null },
    });

    const accessToken = signAccessToken({ sub: user.id, role: user.role });
    const refreshToken = signRefreshToken({ sub: user.id, role: user.role });
    await userService.setRefreshToken(user.id, refreshToken);

    return { accessToken, refreshToken };
  },

  async requestPasswordReset(email: string) {
    const user = await userService.findByEmail(email);
    if (!user) throw new ApiError(404, 'No account found with that email', 'EMAIL_NOT_FOUND');

    const otp = await userService.issuePasswordOtp(user.id);
    const html = renderEmail({
      heading: 'Reset your password',
      greeting: `Hello ${user.firstName},`,
      intro: 'Use the verification code below to reset your password.',
      otp,
      note: 'This code expires in 15 minutes. If you did not request a reset, you can safely ignore this email.',
    });
    sendEmail(
      user.email,
      'Your Hillside Hotel password reset code',
      `Your password reset code is ${otp}. It expires in 15 minutes.`,
      html,
    ).catch((e) => logger.error('reset OTP email failed', e));
  },

  async verifyResetOtp(email: string, otp: string) {
    const user = await userService.findByEmail(email);
    const hashed = hashResetToken(otp);

    if (
      !user ||
      user.passwordResetToken !== hashed ||
      !user.passwordResetTokenExpiry ||
      user.passwordResetTokenExpiry < new Date()
    )
      throw invalidTokenError(400);
  },

  async setPasswordWithToken(email: string, token: string, newPassword: string) {
    const user = await userService.findByEmail(email);
    const hashed = hashResetToken(token);

    if (
      !user ||
      user.passwordResetToken !== hashed ||
      !user.passwordResetTokenExpiry ||
      user.passwordResetTokenExpiry < new Date()
    )
      throw invalidTokenError(400);

    const password = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password,
        mustChangePassword: false,
        passwordResetToken: null,
        passwordResetTokenExpiry: null,
        refreshToken: null,
      },
    });
  },

  async logout(userId: number, refreshToken: string) {
    const user = await userService.findById(userId);
    if (!user || !user.refreshToken) throw invalidTokenError();

    const ok = tokensMatch(refreshToken, user.refreshToken);
    if (!ok) throw invalidTokenError();

    await userService.setRefreshToken(userId, null);
  },
};
