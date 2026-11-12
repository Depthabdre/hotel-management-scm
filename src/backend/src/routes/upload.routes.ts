import { Router } from 'express';
import { Role } from '@prisma/client';
import { Request, Response } from 'express';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validateQuery } from '../middleware/validate';
import { uploadImage } from '../middleware/upload';
import { asyncHandler } from '../utils/async-handler';
import { ApiError } from '../utils/api-error';
import { sendSuccess } from '../utils/send-response';
import { uploadService } from '../services/upload.service';
import { UploadImageQuery, uploadImageQuerySchema } from '../validators/room-type.validators';

const router = Router();

/**
 * @openapi
 * /upload/image:
 *   post:
 *     tags: [Upload]
 *     summary: Upload one image and get back its url
 *     description: >
 *       Upload first and attach the returned url and publicId to a record afterwards. Keep the
 *       publicId so the asset can be deleted later.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: folder, schema: { type: string, enum: [room-types, hotel] } }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       201: { description: Image uploaded }
 *       400: { description: Missing file, wrong type, or over 10MB }
 */
router.post(
  '/image',
  authenticate,
  authorize(Role.OWNER, Role.MANAGER, Role.ADMIN),
  uploadImage,
  validateQuery(uploadImageQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) throw new ApiError(400, 'No image uploaded', 'VALIDATION_ERROR');

    const { folder } = res.locals.query as UploadImageQuery;
    const data = await uploadService.uploadImage(req.file.buffer, folder);
    sendSuccess(res, { status: 201, message: 'Image uploaded', data });
  }),
);

export default router;
