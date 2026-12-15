import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import * as path from 'path';

export const MAX_MEDICAL_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);

export const CLINICAL_UPLOAD_MULTER_OPTIONS: MulterOptions = {
  limits: {
    fileSize: MAX_MEDICAL_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const mime = String(file?.mimetype || '').toLowerCase();
    const ext = path.extname(String(file?.originalname || '')).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime) && (!ext || !ALLOWED_EXTENSIONS.has(ext))) {
      callback(
        new BadRequestException(
          'Unsupported file format. Only PDF, JPG, PNG, and WEBP files up to 10MB are permitted.',
        ) as unknown as Error,
        false,
      );
      return;
    }
    if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
      callback(
        new BadRequestException(
          'Unsupported file extension. Only PDF, JPG, PNG, and WEBP files are permitted.',
        ) as unknown as Error,
        false,
      );
      return;
    }
    callback(null, true);
  },
};
