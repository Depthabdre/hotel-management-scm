import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import type { Attachment } from 'nodemailer/lib/mailer';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export default async function sendEmail(
  to: string,
  subject: string,
  text = '',
  html = '',
  attachments: Attachment[] = [],
) {
  await transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject,
    ...(html ? { html } : { text: text || subject }),
    ...(attachments.length ? { attachments } : {}),
  });
  logger.info(`Email sent to ${to}`);
}
