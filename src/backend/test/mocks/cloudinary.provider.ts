// Attaching an image never uploads, but replacing one deletes the old asset, so keep that local.
export const cloudinary = {
  config: jest.fn(),
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
};
