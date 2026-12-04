import { DocumentVersion } from '../models/DocumentVersion';
import type { AuthUser } from '../types/auth';
import { AppError, isDuplicateKey } from '../utils/AppError';
import { iso, safeFileName } from '../utils/text';
import { extractDocumentText } from './extractText';
import { userNames } from './lookups';
import { requireProject } from './projectService';

function presentVersion(
  version: {
    _id: { toString(): string };
    projectId: { toString(): string };
    versionNumber: number;
    originalFileName: string;
    mimeType: string;
    uploadedBy: { toString(): string };
    uploadedAt: Date;
    processingStatus: string;
    originalContent?: string;
  },
  names: Map<string, string>,
  includeContent: boolean,
) {
  return {
    id: version._id.toString(),
    projectId: version.projectId.toString(),
    versionNumber: version.versionNumber,
    originalFileName: version.originalFileName,
    mimeType: version.mimeType,
    uploadedBy: { id: version.uploadedBy.toString(), name: names.get(version.uploadedBy.toString()) ?? 'Unknown' },
    uploadedAt: iso(version.uploadedAt),
    processingStatus: version.processingStatus,
    ...(includeContent ? { originalContent: version.originalContent ?? '' } : {}),
  };
}

async function decorate(
  organisationId: string,
  versions: Array<{
    _id: { toString(): string };
    projectId: { toString(): string };
    versionNumber: number;
    originalFileName: string;
    mimeType: string;
    uploadedBy: { toString(): string };
    uploadedAt: Date;
    processingStatus: string;
    originalContent?: string;
  }>,
  includeContent: boolean,
) {
  const names = await userNames(organisationId, versions.map((version) => version.uploadedBy.toString()));
  return versions.map((version) => presentVersion(version, names, includeContent));
}

export async function listVersions(user: AuthUser, projectId: string) {
  await requireProject(user.organisationId, projectId);
  const versions = await DocumentVersion.find({ organisationId: user.organisationId, projectId })
    .sort({ versionNumber: 1 })
    .select('-originalContent')
    .lean();
  return decorate(user.organisationId, versions, false);
}

export async function getVersion(user: AuthUser, projectId: string, documentId: string) {
  if (user.role === 'MARKETING' || user.role === 'SALES') {
    throw new AppError(403, 'Document drafts are restricted to design and review');
  }
  await requireProject(user.organisationId, projectId);
  const version = await DocumentVersion.findOne({
    _id: documentId,
    projectId,
    organisationId: user.organisationId,
  }).lean();
  if (!version) throw new AppError(404, 'Document not found');
  const [presented] = await decorate(user.organisationId, [version], true);
  return presented;
}

export async function uploadVersion(user: AuthUser, projectId: string, file: Express.Multer.File) {
  await requireProject(user.organisationId, projectId);
  const originalContent = await extractDocumentText(file);
  const originalFileName = safeFileName(file.originalname);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const latest = await DocumentVersion.findOne({ organisationId: user.organisationId, projectId })
      .sort({ versionNumber: -1 })
      .select('versionNumber')
      .lean();
    const versionNumber = (latest?.versionNumber ?? 0) + 1;
    try {
      const created = await DocumentVersion.create({
        projectId,
        organisationId: user.organisationId,
        versionNumber,
        originalFileName,
        mimeType: file.mimetype,
        originalContent,
        uploadedBy: user.id,
        uploadedAt: new Date(),
        processingStatus: 'EXTRACTED',
      });
      return getVersion(user, projectId, created._id.toString());
    } catch (error) {
      if (isDuplicateKey(error) && attempt === 0) continue;
      throw error;
    }
  }
  throw new AppError(409, 'The version could not be saved. Try the upload again.');
}
