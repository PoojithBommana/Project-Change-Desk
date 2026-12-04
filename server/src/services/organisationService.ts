import { Organisation } from '../models/Organisation';
import type { AuthUser } from '../types/auth';
import { AppError } from '../utils/AppError';

interface SettingsInput {
  name?: string;
  logo?: string;
  primaryColor?: string;
  approvalSettings?: {
    requireCommentOnReject: boolean;
    notifyDepartmentsOnApproval: boolean;
  };
}

function present(organisation: {
  _id: { toString(): string };
  name: string;
  slug: string;
  logo: string;
  primaryColor: string;
  approvalSettings: { requireCommentOnReject: boolean; notifyDepartmentsOnApproval: boolean };
}) {
  return {
    id: organisation._id.toString(),
    name: organisation.name,
    slug: organisation.slug,
    logo: organisation.logo,
    primaryColor: organisation.primaryColor,
    approvalSettings: {
      requireCommentOnReject: organisation.approvalSettings.requireCommentOnReject,
      notifyDepartmentsOnApproval: organisation.approvalSettings.notifyDepartmentsOnApproval,
    },
  };
}

export async function getOrganisation(user: AuthUser) {
  const organisation = await Organisation.findById(user.organisationId);
  if (!organisation) throw new AppError(404, 'Organisation not found');
  return present(organisation);
}

export async function updateOrganisation(user: AuthUser, input: SettingsInput) {
  const organisation = await Organisation.findById(user.organisationId);
  if (!organisation) throw new AppError(404, 'Organisation not found');
  if (input.name !== undefined) organisation.name = input.name;
  if (input.logo !== undefined) organisation.logo = input.logo;
  if (input.primaryColor !== undefined) organisation.primaryColor = input.primaryColor;
  if (input.approvalSettings) {
    organisation.approvalSettings.requireCommentOnReject = input.approvalSettings.requireCommentOnReject;
    organisation.approvalSettings.notifyDepartmentsOnApproval = input.approvalSettings.notifyDepartmentsOnApproval;
  }
  await organisation.save();
  return present(organisation);
}
