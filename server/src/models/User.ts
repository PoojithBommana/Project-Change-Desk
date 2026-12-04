import { Schema, model, type InferSchemaType } from 'mongoose';
import { ROLES } from '../constants';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.index({ organisationId: 1, role: 1 });
userSchema.index({ organisationId: 1, _id: 1 });

userSchema.set('toJSON', {
  transform(_doc, ret: Record<string, unknown>) {
    delete ret.passwordHash;
    return ret;
  },
});

export type UserDocument = InferSchemaType<typeof userSchema> & { _id: Schema.Types.ObjectId };

export const User = model('User', userSchema);
