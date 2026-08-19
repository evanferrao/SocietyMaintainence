import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary if env vars are present
if (
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadPhoto(file: File): Promise<string | null> {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid image type. Only JPG, PNG, and WebP are allowed.');
  }

  // 5MB limit
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('File size exceeds 5MB limit.');
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const base64Data = `data:${file.type};base64,${buffer.toString('base64')}`;

  // If Cloudinary credentials are configured, upload to Cloudinary
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    try {
      const result = await cloudinary.uploader.upload(base64Data, {
        folder: 'society_complaints',
        resource_type: 'image',
      });
      return result.secure_url;
    } catch (error) {
      console.error('[Cloudinary Upload Error]', error);
      // Fallback to data url if upload failed
      return base64Data;
    }
  }

  // Graceful local/development fallback: return base64 Data URL so images display without Cloudinary setup
  return base64Data;
}
