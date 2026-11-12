import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { userService } from '../services/user.service';
import { sendSuccess } from '../utils/send-response';
import { serializeUser } from '../serializers/user.serializer';
import { notFoundError } from '../utils/errors';

export const authController = {
  async login(req: Request, res: Response) {
    const data = await authService.login(req.body);
    sendSuccess(res, { message: 'Login successful', data });
  },

  async refresh(req: Request, res: Response) {
    const data = await authService.refresh(req.body.refreshToken);
    sendSuccess(res, { message: 'Token refreshed', data });
  },

  async changePassword(req: Request, res: Response) {
    const { currentPassword, newPassword } = req.body;
    const data = await authService.changePassword(req.user!.id, currentPassword, newPassword);
    sendSuccess(res, { status: 200, message: 'Password changed successfully', data });
  },

  async forgotPassword(req: Request, res: Response) {
    await authService.requestPasswordReset(req.body.email);
    sendSuccess(res, {
      status: 200,
      message: 'A password reset code has been sent to your email.',
    });
  },

  async verifyResetOtp(req: Request, res: Response) {
    await authService.verifyResetOtp(req.body.email, req.body.otp);
    sendSuccess(res, { status: 200, message: 'Code verified', data: { valid: true } });
  },

  async resetPassword(req: Request, res: Response) {
    const { email, resetToken, newPassword } = req.body;
    await authService.setPasswordWithToken(email, resetToken, newPassword);
    sendSuccess(res, { status: 200, message: 'Password reset successfully' });
  },

  async logout(req: Request, res: Response) {
    await authService.logout(req.user!.id, req.body.refreshToken);
    sendSuccess(res, { message: 'Logout successful', data: {} });
  },

  async me(req: Request, res: Response) {
    const user = await userService.findById(req.user!.id);
    if (!user) throw notFoundError('User');
    sendSuccess(res, { message: 'User fetched successfully', data: serializeUser(user) });
  },
};
