import { Schema, model, type InferSchemaType } from 'mongoose';
import { DECISIONS } from '../constants';

const approvalSchema = new Schema(
  {
    detectedChangeId: { type: Schema.Types.ObjectId, ref: 'DetectedChange', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    decision: { type: String, enum: DECISIONS, required: true },
    comment: { type: String, default: '', maxlength: 2000 },
    decidedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

approvalSchema.index({ organisationId: 1, detectedChangeId: 1, decidedAt: -1 });
approvalSchema.index({ organisationId: 1, _id: 1 });

export type ApprovalDocument = InferSchemaType<typeof approvalSchema> & { _id: Schema.Types.ObjectId };

export const Approval = model('Approval', approvalSchema);
