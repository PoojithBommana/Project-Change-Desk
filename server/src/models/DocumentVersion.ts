import { Schema, model, type InferSchemaType } from 'mongoose';
import { DOCUMENT_STATUSES } from '../constants';

const documentVersionSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    versionNumber: { type: Number, required: true, min: 1 },
    originalFileName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    originalContent: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, required: true },
    processingStatus: { type: String, enum: DOCUMENT_STATUSES, required: true },
  },
  { timestamps: true },
);

documentVersionSchema.index({ organisationId: 1, projectId: 1, versionNumber: 1 }, { unique: true });
documentVersionSchema.index({ organisationId: 1, _id: 1 });

export type DocumentVersionDocument = InferSchemaType<typeof documentVersionSchema> & { _id: Schema.Types.ObjectId };

export const DocumentVersion = model('DocumentVersion', documentVersionSchema);
