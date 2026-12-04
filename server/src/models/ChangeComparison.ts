import { Schema, model, type InferSchemaType } from 'mongoose';
import { COMPARISON_ENGINES, COMPARISON_STATUSES } from '../constants';

const changeComparisonSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    oldVersionId: { type: Schema.Types.ObjectId, ref: 'DocumentVersion', required: true },
    newVersionId: { type: Schema.Types.ObjectId, ref: 'DocumentVersion', required: true },
    status: { type: String, enum: COMPARISON_STATUSES, required: true, default: 'PENDING' },
    engine: { type: String, enum: COMPARISON_ENGINES, required: true, default: 'MODEL' },
    errorMessage: { type: String, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

changeComparisonSchema.index(
  { organisationId: 1, projectId: 1, oldVersionId: 1, newVersionId: 1 },
  { unique: true },
);
changeComparisonSchema.index({ organisationId: 1, _id: 1 });

export type ChangeComparisonDocument = InferSchemaType<typeof changeComparisonSchema> & {
  _id: Schema.Types.ObjectId;
};

export const ChangeComparison = model('ChangeComparison', changeComparisonSchema);
