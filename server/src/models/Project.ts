import { Schema, model, type InferSchemaType } from 'mongoose';

const projectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    projectCode: { type: String, required: true, trim: true, maxlength: 40 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

projectSchema.index({ organisationId: 1, projectCode: 1 }, { unique: true });
projectSchema.index({ organisationId: 1, updatedAt: -1 });
projectSchema.index({ organisationId: 1, _id: 1 });

export type ProjectDocument = InferSchemaType<typeof projectSchema> & { _id: Schema.Types.ObjectId };

export const Project = model('Project', projectSchema);
