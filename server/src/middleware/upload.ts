import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { MAX_UPLOAD_BYTES } from '../constants';
import { AppError } from '../utils/AppError';

function fileFilter(_req: Request, file: Express.Multer.File, callback: multer.FileFilterCallback) {
  const name = file.originalname.toLowerCase();
  const mime = file.mimetype.toLowerCase();
  const textFile = name.endsWith('.txt') && (mime.startsWith('text/plain') || mime === 'application/octet-stream');
  const pdfFile = name.endsWith('.pdf') && mime === 'application/pdf';
  if (!textFile && !pdfFile) {
    callback(new AppError(400, 'Upload a TXT or text-based PDF file'));
    return;
  }
  callback(null, true);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter,
});

export function uploadSingle(req: Request, res: Response, next: NextFunction) {
  upload.single('file')(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof AppError) {
      next(error);
      return;
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(new AppError(413, 'File exceeds the 5 MB limit'));
      return;
    }
    const message = error instanceof Error ? error.message : 'The file could not be uploaded';
    next(new AppError(400, message));
  });
}
