import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import request from 'supertest';
import type { Department, Role } from '../constants';
import { app } from '../app';
import { ChangeComparison } from '../models/ChangeComparison';
import { DetectedChange } from '../models/DetectedChange';
import { Organisation } from '../models/Organisation';
import { Project } from '../models/Project';
import { User } from '../models/User';

export async function createOrganisation(name: string, slug: string, primaryColor: string) {
  return Organisation.create({
    name,
    slug,
    logo: '',
    primaryColor,
    approvalSettings: { requireCommentOnReject: true, notifyDepartmentsOnApproval: true },
  });
}

export async function createUser(organisationId: mongoose.Types.ObjectId | string, role: Role, email: string, name: string) {
  return User.create({
    name,
    email,
    passwordHash: await bcrypt.hash('Demo@123', 4),
    role,
    organisationId,
    isActive: true,
  });
}

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function roleForEmail(email: string): Role {
  if (email.includes('marketing')) return 'MARKETING';
  if (email.includes('sales')) return 'SALES';
  if (email.includes('reviewer')) return 'REVIEWER';
  return 'DESIGNER';
}

export async function loginAs(email: string, role: Role = roleForEmail(email)) {
  const response = await request(app).post('/api/auth/login').send({ email, password: 'Demo@123', role });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${email}: ${response.status}`);
  }
  return response.body.data.token as string;
}

export async function createPendingChange(input: {
  organisationId: mongoose.Types.ObjectId | string;
  projectId: mongoose.Types.ObjectId | string;
  createdBy: mongoose.Types.ObjectId | string;
  departments?: Department[];
  fieldName?: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
}) {
  const comparison = await ChangeComparison.create({
    projectId: input.projectId,
    organisationId: input.organisationId,
    oldVersionId: new mongoose.Types.ObjectId(),
    newVersionId: new mongoose.Types.ObjectId(),
    status: 'COMPLETED',
    engine: 'MODEL',
    createdBy: input.createdBy,
  });
  return DetectedChange.create({
    comparisonId: comparison._id,
    projectId: input.projectId,
    organisationId: input.organisationId,
    fieldName: input.fieldName ?? 'Entrance facade',
    oldValue: 'limestone',
    newValue: 'terracotta',
    oldEvidence: 'Entrance facade: limestone.',
    newEvidence: 'Entrance facade: terracotta.',
    affectedDepartments: input.departments ?? ['MARKETING'],
    suggestedAction: 'Update marketing brochures and project images.',
    impactType: 'INFERRED',
    confidence: 0.95,
    status: input.status ?? 'PENDING',
  });
}

export async function createProject(organisationId: mongoose.Types.ObjectId | string, createdBy: mongoose.Types.ObjectId | string, name: string, projectCode: string) {
  return Project.create({
    name,
    projectCode,
    description: 'Test project',
    organisationId,
    createdBy,
  });
}
