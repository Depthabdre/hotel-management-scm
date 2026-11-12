import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import { sendSuccess } from '../utils/send-response';
import { ListUsersQuery } from '../validators/user.validators';
import { serializeUser } from '../serializers/user.serializer';
import { parseId } from '../utils/parse-id';

export const userController = {
  async create(req: Request, res: Response) {
    const data = await userService.createUser(req.body, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, {
      status: 201,
      message: 'User created; activation email sent',
      data: serializeUser(data),
    });
  },

  async list(req: Request, res: Response) {
    const { data, meta } = await userService.listUsers(
      {
        id: req.user!.id,
        role: req.user!.role,
      },
      res.locals.query as ListUsersQuery,
    );

    sendSuccess(res, {
      message: 'Users retrieved successfully',
      data: data.map(serializeUser),
      meta,
    });
  },

  async update(req: Request, res: Response) {
    const caller = { id: req.user!.id, role: req.user!.role };
    const data = await userService.updateUser(parseId(req.params.id), req.body, caller);

    sendSuccess(res, {
      message: 'User updated successfully',
      data: serializeUser(data),
    });
  },
};
