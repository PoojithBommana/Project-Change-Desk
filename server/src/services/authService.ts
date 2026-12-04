import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { getEnv } from '../config/env';
import type { Role } from '../constants';
import { Organisation } from '../models/Organisation';
import { RefreshSession } from '../models/RefreshSession';
import { User } from '../models/User';
import type { AuthUser } from '../types/auth';
import { AppError, isDuplicateKey } from '../utils/AppError';
import { readRefreshPayload, signAccessToken, signRefreshToken } from '../utils/tokens';

const REFRESH_MS = 30 * 24 * 60 * 60 * 1000;

const ROLE_LABEL: Record<Role, string> = {
  DESIGNER: 'Designer',
  REVIEWER: 'Reviewer',
  MARKETING: 'Marketing',
  SALES: 'Sales',
};

function presentUser(user: { _id: { toString(): string }; name: string; email: string; role: AuthUser['role']; organisationId: { toString(): string }; isActive: boolean }) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    organisationId: user.organisationId.toString(),
    isActive: user.isActive,
  };
}

function presentOrganisation(organisation: {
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

async function loadProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user || !user.isActive) throw new AppError(401, 'Authentication required');
  const organisation = await Organisation.findById(user.organisationId);
  if (!organisation) throw new AppError(401, 'Authentication required');
  return { user: presentUser(user), organisation: presentOrganisation(organisation) };
}

async function issueTokens(userId: string) {
  const jti = crypto.randomUUID();
  const refreshToken = signRefreshToken(userId, jti);
  await RefreshSession.create({
    userId,
    jti,
    expiresAt: new Date(Date.now() + REFRESH_MS),
  });
  return { token: signAccessToken(userId), refreshToken };
}

async function passwordMatches(password: string, hash: string) {
  if (await bcrypt.compare(password, hash)) return true;
  // The sign-in hint used to end the password sentence with a period, so a copied value includes it.
  if (getEnv().NODE_ENV === 'development' && password.endsWith('.') && password.length > 1) {
    return bcrypt.compare(password.slice(0, -1), hash);
  }
  return false;
}

export async function login(email: string, password: string, role: Role) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive) throw new AppError(401, 'Invalid email or password');
  const matches = await passwordMatches(password, user.passwordHash);
  if (!matches) throw new AppError(401, 'Invalid email or password');
  if (user.role !== role) {
    throw new AppError(401, `This account is a ${ROLE_LABEL[user.role]}. Select that role to sign in.`);
  }
  const profile = await loadProfile(user._id.toString());
  return { ...(await issueTokens(user._id.toString())), ...profile };
}

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return base || 'organisation';
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  let slug = base;
  for (let attempt = 2; attempt < 20; attempt += 1) {
    const existing = await Organisation.exists({ slug });
    if (!existing) return slug;
    slug = `${base}-${attempt}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function listOrganisations() {
  const organisations = await Organisation.find().sort({ name: 1 }).select('name slug').lean();
  return organisations.map((organisation) => ({
    id: organisation._id.toString(),
    name: organisation.name,
    slug: organisation.slug,
  }));
}

export async function signup(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
  organisationId?: string;
  organisationName?: string;
}) {
  let organisationId = input.organisationId;
  let createdOrganisationId = '';
  if (!organisationId) {
    const organisation = await Organisation.create({
      name: input.organisationName ?? 'Organisation',
      slug: await uniqueSlug(input.organisationName ?? 'organisation'),
      logo: '',
      primaryColor: '#2C3A4A',
      approvalSettings: { requireCommentOnReject: true, notifyDepartmentsOnApproval: true },
    });
    organisationId = organisation._id.toString();
    createdOrganisationId = organisationId;
  } else {
    const organisation = await Organisation.findById(organisationId).select('_id');
    if (!organisation) throw new AppError(404, 'Organisation not found');
  }

  try {
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      organisationId,
      isActive: true,
    });
    const profile = await loadProfile(user._id.toString());
    return { ...(await issueTokens(user._id.toString())), ...profile };
  } catch (error) {
    if (createdOrganisationId) await Organisation.deleteOne({ _id: createdOrganisationId });
    if (isDuplicateKey(error)) throw new AppError(409, 'An account with this email already exists');
    throw error;
  }
}

export async function currentProfile(user: AuthUser) {
  return loadProfile(user.id);
}

export async function startRefreshSession(userId: string) {
  return issueTokens(userId);
}

export async function refreshAccess(refreshToken: string) {
  let payload: { userId: string; jti: string };
  try {
    payload = readRefreshPayload(refreshToken);
  } catch {
    throw new AppError(401, 'Your session has expired. Sign in again.');
  }

  const session = await RefreshSession.findOne({ jti: payload.jti, userId: payload.userId, revokedAt: null });
  if (!session || session.expiresAt.getTime() <= Date.now()) {
    throw new AppError(401, 'Your session has expired. Sign in again.');
  }

  const user = await User.findById(payload.userId).select('_id isActive');
  if (!user || !user.isActive) throw new AppError(401, 'Your session has expired. Sign in again.');
  return { token: signAccessToken(payload.userId), refreshToken };
}

export async function revokeRefresh(refreshToken: string | undefined) {
  if (!refreshToken) return;
  try {
    const payload = readRefreshPayload(refreshToken);
    await RefreshSession.updateOne({ jti: payload.jti, revokedAt: null }, { revokedAt: new Date() });
  } catch {
    // An expired refresh token is already unusable. The client still clears its copy.
  }
}
