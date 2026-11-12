import multer from 'multer';
import { ApiError } from '../utils/api-error';
import { Request, Response, NextFunction } from 'express';

const ALLOWED = ['image/jpeg', 'image/png', 'application/pdf'];

const single = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype))
      return cb(
        new ApiError(400, 'Unsupported file type. Use JPEG, PNG, or PDF', 'VALIDATION_ERROR'),
      );
    cb(null, true);
  },
}).single('file');

export const uploadIdPhoto = (req: Request, res: Response, next: NextFunction) => {
  single(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 5MB)' : err.message;
      return next(new ApiError(400, message, 'VALIDATION_ERROR'));
    }

    if (err) return next(err);
    next();
  });
};

// A single image, uploaded before the record that will reference it exists.
const image = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/'))
      return cb(new ApiError(400, 'Only images are allowed', 'VALIDATION_ERROR'));
    cb(null, true);
  },
}).single('file');

export const uploadImage = (req: Request, res: Response, next: NextFunction) => {
  image(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 10MB' : err.message;
      return next(new ApiError(400, message, 'VALIDATION_ERROR'));
    }
    if (err) return next(err);
    next();
  });
};

// Gallery uploads accept several images at once, images only.
const gallery = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/'))
      return cb(new ApiError(400, 'Only images are allowed', 'VALIDATION_ERROR'));
    cb(null, true);
  },
}).array('files', 10);

export const uploadRoomTypeImages = (req: Request, res: Response, next: NextFunction) => {
  gallery(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Each image must be under 10MB'
          : err.code === 'LIMIT_FILE_COUNT'
            ? 'Up to 10 images at a time'
            : err.message;
      return next(new ApiError(400, message, 'VALIDATION_ERROR'));
    }
    if (err) return next(err);
    next();
  });
};
