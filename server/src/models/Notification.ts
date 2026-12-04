import { Schema, model, type InferSchemaType } from 'mongoose';
import { DEPARTMENTS } from '../constants';

const notificationSchema = new Schema(
  {
    organisationId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    targetDepartment: { type: String, enum: DEPARTMENTS, default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    detectedChangeId: { type: Schema.Types.ObjectId, ref: 'DetectedChange', required: true },
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 2000 },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ organisationId: 1, userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ organisationId: 1, targetDepartment: 1, createdAt: -1 });
notificationSchema.index({ organisationId: 1, _id: 1 });

export type NotificationDocument = InferSchemaType<typeof notificationSchema> & { _id: Schema.Types.ObjectId };

export const Notification = model('Notification', notificationSchema);
