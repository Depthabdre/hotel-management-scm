import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { prisma } from '../prisma/client';
import { NotificationType, Prisma, Role, User } from '@prisma/client';
import { ApiError } from '../utils/api-error';
import { hashToken } from '../utils/token-hash';
import { CreateUserInput, ListUsersQuery, UpdateUserInput } from '../validators/user.validators';
import { logger } from '../utils/logger';
import sendEmail from '../providers/email.provider';
import { generateOtp, generateResetToken } from '../utils/reset-token';
import { forbiddenError, notFoundError } from '../utils/errors';
import { renderEmail } from '../providers/email-template';
import { auditService, AuditAction, AuditEntity, diffFields } from './audit.service';
import { notificationService } from './notification.service';

const ASSIGNABLE_ROLES: Record<Role, Role[]> = {
  OWNER: [Role.ADMIN, Role.MANAGER, Role.FRONT_DESK, Role.HOUSE_KEEPING, Role.ACCOUNTANT],
  ADMIN: [Role.MANAGER, Role.FRONT_DESK, Role.HOUSE_KEEPING, Role.ACCOUNTANT],
  MANAGER: [Role.FRONT_DESK, Role.HOUSE_KEEPING, Role.ACCOUNTANT],
  FRONT_DESK: [],
  HOUSE_KEEPING: [],
  ACCOUNTANT: [],
};

export const userService = {
  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  findById(id: number): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  },

  async setRefreshToken(userId: number, refreshToken: string | null) {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: refreshToken ? hashToken(refreshToken) : null },
    });
  },

  async issuePasswordOtp(userId: number): Promise<string> {
    const { otp, hashedOtp, expiresAt } = generateOtp();
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordResetToken: hashedOtp,
        passwordResetTokenExpiry: expiresAt,
      },
    });
    return otp;
  },

  async issuePasswordToken(userId: number): Promise<string> {
    const {
      rawToken,
      hashedToken: passwordResetToken,
      expiresAt: passwordResetTokenExpiry,
    } = generateResetToken();

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordResetToken,
        passwordResetTokenExpiry,
      },
    });

    return rawToken;
  },

  placeholderPassword() {
    return bcrypt.hash(crypto.randomBytes(32).toString('hex'), env.BCRYPT_SALT_ROUNDS);
  },

  async sendActivationEmail(user: User, intro: string) {
    const rawToken = await this.issuePasswordToken(user.id);
    const link = `${env.FRONTEND_URL}/set-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;
    const html = renderEmail({
      heading: 'Welcome to Hillside Hotel',
      greeting: `Hello ${user.firstName},`,
      intro,
      button: { label: 'Activate Account', url: link },
      note: 'For security reasons you will be asked to change your password on first login. This link expires in 15 minutes.',
    });
    sendEmail(
      user.email,
      'Activate your Hillside Hotel account',
      `Activate your account: ${link}`,
      html,
    ).catch((e) => logger.error('activation email failed', e));
  },

  async createUser(input: CreateUserInput, creator: { id: number; role: Role }) {
    if (!ASSIGNABLE_ROLES[creator.role].includes(input.role))
      throw forbiddenError(`You cannot create ${input.role} account`);

    const existingUser = await this.findByEmail(input.email);
    if (existingUser) throw new ApiError(409, 'Email already exists', 'USER_EXISTS');

    await this.assertTelegramUsernameFree(input.telegramUsername);

    const user = await prisma.user.create({
      data: {
        ...input,
        password: await this.placeholderPassword(),
        mustChangePassword: true,
      },
    });

    await this.sendActivationEmail(user, 'Your account has been created by an administrator.');

    await auditService.record({
      userId: creator.id,
      action: AuditAction.CREATE,
      entity: AuditEntity.USER,
      entityId: user.id,
      summary: `User ${user.email} created`,
      after: { email: user.email, role: user.role },
    });

    await notificationService.notify({
      type: NotificationType.USER_CREATED,
      title: `New ${user.role} account created`,
      body: `${user.firstName} ${user.lastName} was added as ${user.role}`,
      link: '/staff',
      entity: AuditEntity.USER,
      entityId: user.id,
      actorId: creator.id,
    });

    return user;
  },

  async listUsers(caller: { id: number; role: Role }, query: ListUsersQuery) {
    const { page, limit, search, role, includeInactive, active } = query;

    // allow filtering by role
    const assignable = ASSIGNABLE_ROLES[caller.role];
    const roles = role ? assignable.filter((r) => r == role) : assignable;

    const where: Prisma.UserWhereInput = {
      id: { not: caller.id },
      role: { in: roles },
      ...(active !== undefined ? { active } : includeInactive ? {} : { active: true }),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return { data: data, meta: { total, page, limit } };
  },

  // Two accounts sharing a handle would mention the same person twice in one group alert.
  async assertTelegramUsernameFree(username?: string | null) {
    if (!username) return;

    const taken = await prisma.user.findUnique({ where: { telegramUsername: username } });
    if (taken)
      throw new ApiError(
        409,
        'That Telegram username is already linked to another account',
        'TELEGRAM_USERNAME_TAKEN',
      );
  },

  async updateUser(id: number, input: UpdateUserInput, caller: { id: number; role: Role }) {
    const user = await this.findById(id);
    if (!user) throw notFoundError('User');

    const isSelf = caller.id === id;

    if (!isSelf && !ASSIGNABLE_ROLES[caller.role].includes(user.role))
      throw forbiddenError(`You cannot update ${user.role} account`);

    if (input.role) {
      if (isSelf) throw forbiddenError('You cannot change your own role');
      if (!ASSIGNABLE_ROLES[caller.role].includes(input.role))
        throw forbiddenError(`You cannot assign ${input.role} role`);
    }

    if (input.active !== undefined && isSelf)
      throw forbiddenError('You cannot change your own account status');

    if (input.email && input.email !== user.email) {
      const existing = await this.findByEmail(input.email);
      if (existing) throw new ApiError(409, 'Email already exists', 'USER_EXISTS');
    }

    if (input.telegramUsername && input.telegramUsername !== user.telegramUsername)
      await this.assertTelegramUsernameFree(input.telegramUsername);

    const reactivating = input.active === true && !user.active;
    const deactivating = input.active === false && user.active;

    const data: Prisma.UserUpdateInput = { ...input };
    if (reactivating) {
      data.password = await this.placeholderPassword();
      data.mustChangePassword = true;
      data.refreshToken = null;
    }
    if (deactivating) data.refreshToken = null;

    const updated = await prisma.user.update({ where: { id }, data });

    if (reactivating) await this.sendActivationEmail(updated, 'Your account has been reactivated.');

    const changes = diffFields(user, input, [
      'firstName',
      'middleName',
      'lastName',
      'email',
      'role',
      'active',
      'telegramUsername',
    ]);
    await auditService.record({
      userId: caller.id,
      action: AuditAction.UPDATE,
      entity: AuditEntity.USER,
      entityId: id,
      summary: `User ${id} updated`,
      before: changes.before,
      after: changes.after,
    });

    return updated;
  },
};
