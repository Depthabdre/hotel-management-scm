import crypto from 'crypto';

// 15 minutes
const RESET_TOKEN_TTL = 15 * 60 * 1000;
const OTP_TTL = 15 * 60 * 1000;

export function generateOtp() {
  // always 6 digits
  const otp = String(crypto.randomInt(100_000, 1_000_000));
  return {
    otp,
    hashedOtp: hashResetToken(otp),
    expiresAt: new Date(Date.now() + OTP_TTL),
  };
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return {
    rawToken,
    hashedToken: hashResetToken(rawToken),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL),
  };
}
