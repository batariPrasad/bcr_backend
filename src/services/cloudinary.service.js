import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

if (env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export async function uploadImage(buffer) {
  if (!env.CLOUDINARY_CLOUD_NAME) {
    return { url: 'https://via.placeholder.com/400x250?text=Vehicle', mocked: true };
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'bcr/vehicles' },
      (err, result) => (err ? reject(err) : resolve({ url: result.secure_url })),
    );
    stream.end(buffer);
  });
}
