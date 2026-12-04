import { Schema, model, type InferSchemaType } from 'mongoose';

const approvalSettingsSchema = new Schema(
  {
    requireCommentOnReject: { type: Boolean, default: true },
    notifyDepartmentsOnApproval: { type: Boolean, default: true },
  },
  { _id: false },
);

const organisationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logo: { type: String, default: '', trim: true, maxlength: 500 },
    primaryColor: { type: String, required: true, default: '#0E2744', match: /^#[0-9A-Fa-f]{6}$/ },
    approvalSettings: { type: approvalSettingsSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export type OrganisationDocument = InferSchemaType<typeof organisationSchema> & { _id: Schema.Types.ObjectId };

export const Organisation = model('Organisation', organisationSchema);
