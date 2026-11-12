import '../providers/cloudinary.provider';
import { cloudinary } from '../providers/cloudinary.provider';
import { UploadApiErrorResponse, UploadApiResponse } from 'cloudinary';

export interface UploadedAsset {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export const uploadService = {
  uploadIdImage(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'guest-ids',
          resource_type: 'auto',
        },
        (err: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
          if (err || !result) return reject(err ?? new Error('Cloudinary upload failed'));
          resolve(result.secure_url);
        },
      );
      stream.end(buffer);
    });
  },

  // Images are uploaded before the record that will use them exists, so the folder is the
  // caller's choice rather than a per record one.
  uploadImage(buffer: Buffer, folder: string): Promise<UploadedAsset> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'image' },
        (err: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
          if (err || !result) return reject(err ?? new Error('Cloudinary upload failed'));
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        },
      );
      stream.end(buffer);
    });
  },

  async destroy(publicId: string) {
    await cloudinary.uploader.destroy(publicId);
  },
};
