import { Schema, model, type InferSchemaType } from 'mongoose';
import { CHANGE_STATUSES, DEPARTMENTS, IMPACT_TYPES } from '../constants';

const detectedChangeSchema = new Schema(
  {
    comparisonId: { type: Schema.Types.ObjectId, ref: 'ChangeComparison', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    fieldName: { type: String, required: true, trim: true, maxlength: 200 },
    oldValue: { type: String, required: true, maxlength: 2000 },
    newValue: { type: String, required: true, maxlength: 2000 },
    oldEvidence: { type: String, required: true, maxlength: 2000 },
    newEvidence: { type: String, required: true, maxlength: 2000 },
    affectedDepartments: { type: [{ type: String, enum: DEPARTMENTS }], required: true },
    suggestedAction: { type: String, required: true, maxlength: 1000 },
    likelyEffect: { type: String, default: '', maxlength: 500 },
    impactType: { type: String, enum: IMPACT_TYPES, required: true },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    status: { type: String, enum: CHANGE_STATUSES, required: true, default: 'PENDING' },
  },
  { timestamps: true },
);

detectedChangeSchema.index({ organisationId: 1, status: 1, createdAt: -1 });
detectedChangeSchema.index({ organisationId: 1, comparisonId: 1 });
detectedChangeSchema.index({ organisationId: 1, projectId: 1, status: 1 });
detectedChangeSchema.index({ organisationId: 1, affectedDepartments: 1, status: 1 });
detectedChangeSchema.index({ organisationId: 1, _id: 1 });

export type DetectedChangeDocument = InferSchemaType<typeof detectedChangeSchema> & {
  _id: Schema.Types.ObjectId;
};

export const DetectedChange = model('DetectedChange', detectedChangeSchema);
