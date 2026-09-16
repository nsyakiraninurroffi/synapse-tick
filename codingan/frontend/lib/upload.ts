import api from './api';

/**
 * Upload utility for KYC documents (KTP photos, legality docs).
 *
 * Strategy:
 * 1. If NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is set → upload to Cloudinary unsigned preset
 * 2. Otherwise → convert file to base64 data URL for dev mode (works without any cloud service)
 *
 * Returns a URL string that can be stored in ktpPhotoUrl or dokumenLegalitasUrl.
 */

const CLOUDINARY_CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
const CLOUDINARY_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'synapse_kyc';

/** Max file size: 5MB */
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export interface UploadResult {
  success: boolean;
  url: string;
  filename: string;
  error?: string;
}

/**
 * Validate file before upload
 */
function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Format file tidak didukung (${file.type}). Gunakan JPG, PNG, WebP, atau PDF.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `Ukuran file terlalu besar (${(file.size / 1024 / 1024).toFixed(1)}MB). Maksimal 5MB.`;
  }
  return null;
}

/**
 * Upload file to Cloudinary (unsigned preset)
 */
async function uploadToCloudinary(file: File, folder: string): Promise<UploadResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_PRESET);
  formData.append('folder', `synapse-tick/${folder}`);

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/auto/upload`,
      { method: 'POST', body: formData }
    );

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `Upload gagal (HTTP ${res.status})`);
    }

    const data = await res.json();
    return {
      success: true,
      url: data.secure_url,
      filename: file.name,
    };
  } catch (err: any) {
    return {
      success: false,
      url: '',
      filename: file.name,
      error: err.message || 'Upload ke Cloudinary gagal.',
    };
  }
}

/**
 * Convert file to base64 data URL (dev fallback — no external service needed)
 */
function fileToDataUrl(file: File): Promise<UploadResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        success: true,
        url: reader.result as string,
        filename: file.name,
      });
    };
    reader.onerror = () => {
      resolve({
        success: false,
        url: '',
        filename: file.name,
        error: 'Gagal membaca file.',
      });
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Main upload function — auto-selects strategy
 * @param file - The File object from input[type=file]
 * @param folder - Subfolder name (e.g., 'ktp' or 'legalitas')
 */
export async function uploadFile(file: File, folder: string = 'documents'): Promise<UploadResult> {
  // 1. Validate
  const validationError = validateFile(file);
  if (validationError) {
    return { success: false, url: '', filename: file.name, error: validationError };
  }

  // 2. Upload strategy
  if (CLOUDINARY_CLOUD) {
    return uploadToCloudinary(file, folder);
  }

  // 3. Dev fallback — base64 data URL
  console.warn('[Upload] Cloudinary not configured. Using base64 data URL fallback (dev mode).');
  return fileToDataUrl(file);
}

/**
 * Hook-style helper: Create a file input change handler
 */
export function createFileHandler(
  onStart: () => void,
  onSuccess: (result: UploadResult) => void,
  onError: (error: string) => void,
  folder: string = 'documents'
) {
  return async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    onStart();
    const result = await uploadFile(file, folder);

    if (result.success) {
      onSuccess(result);
    } else {
      onError(result.error || 'Upload gagal.');
    }
  };
}
