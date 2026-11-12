import { Request } from 'express';
import { prisma } from '../prisma/client';
import { logger } from '../utils/logger';
import { ListSystemLogsQuery, SystemLogSummaryQuery } from '../validators/system-log.validators';

const rangeWhere = (range?: SystemLogSummaryQuery) =>
  range?.from || range?.to
    ? {
        createdAt: {
          ...(range.from ? { gte: range.from } : {}),
          ...(range.to ? { lt: range.to } : {}),
        },
      }
    : {};

export const errorLogService = {
  // Best-effort capture from the error pipeline; never blocks or throws into the response.
  record(req: Request, statusCode: number, code: string | undefined, message: string) {
    return prisma.errorLog
      .create({
        data: {
          method: req.method,
          path: req.originalUrl,
          statusCode,
          code: code ?? null,
          message,
          userId: req.user?.id ?? null,
          ip: req.ip ?? null,
          userAgent: req.get('user-agent') ?? null,
        },
      })
      .then(() => undefined)
      .catch((e) => logger.error('ErrorLog write failed', e));
  },

  // Status-class breakdown for the System Logs donut.
  async summary(range?: SystemLogSummaryQuery) {
    const groups = await prisma.errorLog.groupBy({
      by: ['statusCode'],
      where: rangeWhere(range),
      _count: { _all: true },
    });

    const sumWhere = (pred: (s: number) => boolean) =>
      groups.filter((g) => pred(g.statusCode)).reduce((s, g) => s + g._count._all, 0);

    const unauthorized = sumWhere((s) => s === 401);
    const forbidden = sumWhere((s) => s === 403);
    const badRequest = sumWhere((s) => s === 400);
    const notFound = sumWhere((s) => s === 404);
    const serverError = sumWhere((s) => s >= 500);
    const total = groups.reduce((s, g) => s + g._count._all, 0);
    const other = total - unauthorized - forbidden - badRequest - notFound - serverError;
    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    return {
      total,
      counts: { unauthorized, forbidden, badRequest, notFound, serverError, other },
      percentages: {
        unauthorized: pct(unauthorized),
        forbidden: pct(forbidden),
        badRequest: pct(badRequest),
        notFound: pct(notFound),
        serverError: pct(serverError),
      },
    };
  },

  serverErrorCount(range?: SystemLogSummaryQuery) {
    return prisma.errorLog.count({
      where: { statusCode: { gte: 500 }, ...rangeWhere(range) },
    });
  },

  // Recent error rows for the System Alert table, with the actor resolved at read time.
  async findAll(query: ListSystemLogsQuery) {
    const { page, limit, statusCode } = query;
    const where = statusCode ? { statusCode } : {};
    const skip = (page - 1) * limit;

    const [rows, total] = await Promise.all([
      prisma.errorLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
      prisma.errorLog.count({ where }),
    ]);

    const userIds = [
      ...new Set(rows.map((r) => r.userId).filter((id): id is number => id != null)),
    ];
    const users = userIds.length
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, firstName: true, lastName: true, role: true },
        })
      : [];
    const byId = new Map(users.map((u) => [u.id, u]));

    const data = rows.map((r) => {
      const user = r.userId ? byId.get(r.userId) : undefined;
      return {
        id: r.id,
        method: r.method,
        path: r.path,
        statusCode: r.statusCode,
        code: r.code,
        actor: r.userId
          ? {
              id: r.userId,
              name: user ? `${user.firstName} ${user.lastName}` : null,
              role: user?.role ?? null,
            }
          : null,
        ip: r.ip,
        userAgent: r.userAgent,
        createdAt: r.createdAt,
      };
    });

    return { data, meta: { page, limit, total } };
  },
};
