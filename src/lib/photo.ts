export const PHOTO_MAX_RAW_BYTES = 10 * 1024 * 1024; // 10 MB input limit
export const PHOTO_MAX_DATA_URL_LENGTH = 80000; // Strictly matches firestore.rules & blueprint
export const PHOTO_TARGET_SIZE = 200; // Crisp 200x200 square avatar (2x retina for 80px-100px frames)

export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

const ALLOWED_PHOTO_EXT = /\.(jpe?g|png|webp)$/i;

export const PHOTO_DATA_URL_PATTERN =
  /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;

export function validatePhotoFile(file: { type: string; size: number; name?: string }): {
  valid: boolean;
  error?: string;
} {
  const mime = (file.type || '').toLowerCase();
  const isAllowedMime = ALLOWED_PHOTO_MIME_TYPES.includes(
    mime as (typeof ALLOWED_PHOTO_MIME_TYPES)[number]
  );
  const isAllowedExt = Boolean(file.name && ALLOWED_PHOTO_EXT.test(file.name));

  // Android gallery/document pickers occasionally return an empty MIME type
  if (!isAllowedMime && !(mime === '' && isAllowedExt)) {
    return {
      valid: false,
      error: 'Please choose a JPG, PNG, or WebP image.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'That file appears to be empty. Please choose another image.',
    };
  }
  if (file.size > PHOTO_MAX_RAW_BYTES) {
    return {
      valid: false,
      error: 'Please choose a photo smaller than 10 MB.',
    };
  }
  return { valid: true };
}

export function validatePhotoDataUrl(photoData: string | undefined): {
  valid: boolean;
  value: string;
  error?: string;
} {
  const value = (photoData ?? '').trim();
  if (value === '') {
    return { valid: true, value: '' };
  }
  if (value.length > PHOTO_MAX_DATA_URL_LENGTH) {
    return {
      valid: false,
      value: '',
      error: 'Profile photo is too large after compression. Please choose a simpler image.',
    };
  }
  if (!PHOTO_DATA_URL_PATTERN.test(value)) {
    return {
      valid: false,
      value: '',
      error: 'Invalid photo format. Please upload a JPG, PNG, or WebP image.',
    };
  }
  return { valid: true, value };
}

function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not read that image. Try another file.'));
    el.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Center-crops and compresses an uploaded image to a crisp 200x200 JPEG data URL
 * via HTML canvas. Re-encoding on canvas also automatically strips EXIF/GPS metadata
 * to protect user privacy.
 */
export async function compressProfilePhoto(file: File): Promise<string> {
  const check = validatePhotoFile(file);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid image file.');
  }

  let objectUrl: string | null = null;
  let img: HTMLImageElement;
  try {
    try {
      objectUrl = URL.createObjectURL(file);
      img = await loadImageFromSrc(objectUrl);
    } catch {
      // Mobile WebView fallback when blob URLs fail
      const rawDataUrl = await readFileAsDataUrl(file);
      img = await loadImageFromSrc(rawDataUrl);
    }

    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (!side || side <= 0) {
      throw new Error('Could not determine image dimensions.');
    }

    const srcX = Math.max(0, Math.floor((img.naturalWidth - side) / 2));
    const srcY = Math.max(0, Math.floor((img.naturalHeight - side) / 2));

    const canvas = document.createElement('canvas');
    canvas.width = PHOTO_TARGET_SIZE;
    canvas.height = PHOTO_TARGET_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process this photo.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PHOTO_TARGET_SIZE, PHOTO_TARGET_SIZE);
    ctx.drawImage(img, srcX, srcY, side, side, 0, 0, PHOTO_TARGET_SIZE, PHOTO_TARGET_SIZE);

    const qualities = [0.82, 0.68, 0.54, 0.42];
    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= PHOTO_MAX_DATA_URL_LENGTH && PHOTO_DATA_URL_PATTERN.test(dataUrl)) {
        return dataUrl;
      }
    }

    // Final smaller fallback for highly detailed images
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 144;
    fallbackCanvas.height = 144;
    const fbCtx = fallbackCanvas.getContext('2d');
    if (!fbCtx) {
      throw new Error('Could not compress this image small enough.');
    }
    fbCtx.fillStyle = '#ffffff';
    fbCtx.fillRect(0, 0, 144, 144);
    fbCtx.drawImage(img, srcX, srcY, side, side, 0, 0, 144, 144);
    const fallbackUrl = fallbackCanvas.toDataURL('image/jpeg', 0.55);
    const validated = validatePhotoDataUrl(fallbackUrl);
    if (!validated.valid) {
      throw new Error(validated.error || 'Could not compress this image small enough.');
    }
    return validated.value;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
