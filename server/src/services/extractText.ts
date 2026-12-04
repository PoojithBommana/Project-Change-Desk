import { createRequire } from 'node:module';
import { MAX_DOCUMENT_CHARS } from '../constants';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

const nodeRequire = createRequire(__filename);
type PdfParse = (data: Buffer) => Promise<{ text?: string }>;

function loadPdfParse(): PdfParse {
  return nodeRequire('pdf-parse/lib/pdf-parse.js') as PdfParse;
}

export async function extractDocumentText(file: Express.Multer.File) {
  if (!file.buffer.byteLength) {
    throw new AppError(400, 'The file is empty');
  }

  const name = file.originalname.toLowerCase();
  const isPdf = name.endsWith('.pdf');
  const header = file.buffer.subarray(0, 5).toString('utf8');

  if (!isPdf && header.startsWith('%PDF')) {
    throw new AppError(400, 'This file looks like a PDF. Upload it with a .pdf extension.');
  }
  if (isPdf && !header.startsWith('%PDF')) {
    throw new AppError(400, 'The PDF file is not valid');
  }

  let text = '';
  if (isPdf) {
    try {
      const parsed = await loadPdfParse()(file.buffer);
      text = parsed.text ?? '';
    } catch (error) {
      logger.error('pdf extraction failed', { message: error instanceof Error ? error.message : 'unknown' });
      throw new AppError(400, 'The PDF could not be read. Upload a text-based PDF or a TXT file.');
    }
  } else {
    text = file.buffer.toString('utf8').replace(/^\uFEFF/, '');
  }

  const trimmed = text.replace(/\u0000/g, '').trim();
  if (!trimmed) {
    throw new AppError(400, 'The document has no extractable text. Upload a text-based PDF or a TXT file.');
  }
  if (trimmed.length > MAX_DOCUMENT_CHARS) {
    throw new AppError(400, 'The document is too long to store');
  }
  return trimmed;
}
