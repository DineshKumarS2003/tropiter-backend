import sharp from 'sharp';

export async function preprocessSoilImage(
  imageBytes: Buffer,
): Promise<{ buffer: Buffer; mimeType: string }> {
  const meta = await sharp(imageBytes).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width <= 0 || height <= 0) {
    throw new Error('Unable to decode selected image');
  }

  const size = Math.min(width, height);
  const offsetX = Math.floor((width - size) / 2);
  const offsetY = Math.floor((height - size) / 2);

  const buffer = await sharp(imageBytes)
    .extract({ left: offsetX, top: offsetY, width: size, height: size })
    .resize(512, 512, { fit: 'fill' })
    .jpeg({ quality: 90 })
    .toBuffer();

  return { buffer, mimeType: 'image/jpeg' };
}
