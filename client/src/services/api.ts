import axios from 'axios';
import type {
  AppNotification,
  AuthUser,
  ChangeRecord,
  ComparisonSummary,
  ComparisonView,
  DashboardData,
  DecisionRecord,
  DocumentVersion,
  Organisation,
  ProjectSummary,
} from '@/types/models';
import { clearToken, readRefreshToken, readToken, writeSession, writeToken } from './storage';

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: { unreadCount?: number };
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://project-change-desk-hul2.onrender.com/api',
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

function isAuthEntry(url: string | undefined) {
  return Boolean(url && (url.includes('/auth/login') || url.includes('/auth/signup') || url.includes('/auth/refresh')));
}

function redirectToLogin() {
  clearToken();
  if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
    window.location.assign('/login');
  }
}

async function refreshAccessToken() {
  const refreshToken = readRefreshToken();
  if (!refreshToken) return null;
  const response = await axios.post<Envelope<{ token: string; refreshToken: string }>>(
    `${api.defaults.baseURL}/auth/refresh`,
    { refreshToken },
    { timeout: 15_000 },
  );
  writeToken(response.data.data.token);
  return response.data.data.token;
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || isAuthEntry(error.config?.url)) {
      return Promise.reject(error);
    }
    const config = error.config as (typeof error.config & { _retry?: boolean }) | undefined;
    if (!config || config._retry) {
      redirectToLogin();
      return Promise.reject(error);
    }
    try {
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null;
      });
      const accessToken = await refreshing;
      if (!accessToken) {
        redirectToLogin();
        return Promise.reject(error);
      }
      config._retry = true;
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${accessToken}`;
      return api.request(config);
    } catch (refreshError) {
      const status = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined;
      if (status === 400 || status === 401) redirectToLogin();
      return Promise.reject(refreshError);
    }
  },
);

export async function loginRequest(email: string, password: string, role: string) {
  const response = await api.post<Envelope<{ token: string; refreshToken: string; user: AuthUser; organisation: Organisation }>>('/auth/login', {
    email,
    password,
    role,
  });
  return response.data.data;
}

export async function signupRequest(input: {
  name: string;
  email: string;
  password: string;
  role: string;
  organisationId?: string;
  organisationName?: string;
}) {
  const response = await api.post<Envelope<{ token: string; refreshToken: string; user: AuthUser; organisation: Organisation }>>('/auth/signup', input);
  return response.data.data;
}

export async function fetchPublicOrganisations() {
  const response = await api.get<Envelope<Array<{ id: string; name: string; slug: string }>>>('/auth/organisations');
  return response.data.data;
}

export async function ensureRefreshToken() {
  if (readRefreshToken() || !readToken()) return;
  const response = await api.post<Envelope<{ token: string; refreshToken: string }>>('/auth/session');
  writeSession(response.data.data.token, response.data.data.refreshToken);
}

export async function logoutRequest() {
  const refreshToken = readRefreshToken();
  await axios.post(`${api.defaults.baseURL}/auth/logout`, refreshToken ? { refreshToken } : {}, { timeout: 10_000 });
}

export async function fetchMe() {
  const response = await api.get<Envelope<{ user: AuthUser; organisation: Organisation }>>('/auth/me');
  return response.data.data;
}

export async function fetchDashboard() {
  const response = await api.get<Envelope<DashboardData>>('/dashboard');
  return response.data.data;
}

export async function fetchProjects(q?: string) {
  const response = await api.get<Envelope<ProjectSummary[]>>('/projects', { params: q ? { q } : {} });
  return response.data.data;
}

export async function fetchProject(projectId: string) {
  const response = await api.get<Envelope<ProjectSummary>>(`/projects/${projectId}`);
  return response.data.data;
}

export async function createProject(input: { name: string; projectCode: string; description: string }) {
  const response = await api.post<Envelope<ProjectSummary>>('/projects', input);
  return response.data.data;
}

export async function deleteProject(projectId: string) {
  const response = await api.delete<Envelope<{ id: string }>>(`/projects/${projectId}`);
  return response.data.data;
}

export async function updateProject(projectId: string, input: { name: string; projectCode: string; description: string }) {
  const response = await api.put<Envelope<ProjectSummary>>(`/projects/${projectId}`, input);
  return response.data.data;
}

export async function fetchDocument(projectId: string, documentId: string) {
  const response = await api.get<Envelope<DocumentVersion>>(`/projects/${projectId}/documents/${documentId}`);
  return response.data.data;
}

export async function fetchVersions(projectId: string) {
  const response = await api.get<Envelope<DocumentVersion[]>>(`/projects/${projectId}/versions`);
  return response.data.data;
}

export async function uploadDocument(projectId: string, file: File, onProgress: (value: number) => void) {
  const body = new FormData();
  body.append('file', file);
  const response = await api.post<Envelope<DocumentVersion>>(`/projects/${projectId}/documents`, body, {
    timeout: 60_000,
    onUploadProgress: (event) => {
      if (!event.total) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return response.data.data;
}

export async function fetchComparisons(projectId: string) {
  const response = await api.get<Envelope<ComparisonSummary[]>>(`/projects/${projectId}/comparisons`);
  return response.data.data;
}

export async function compareVersions(projectId: string, oldVersionId: string, newVersionId: string) {
  const response = await api.post<Envelope<ComparisonView>>(
    `/projects/${projectId}/compare`,
    { oldVersionId, newVersionId },
    { timeout: 120_000 },
  );
  return response.data.data;
}

export async function fetchComparison(comparisonId: string) {
  const response = await api.get<Envelope<ComparisonView>>(`/comparisons/${comparisonId}`);
  return response.data.data;
}

export async function retryComparison(comparisonId: string) {
  const response = await api.post<Envelope<ComparisonView>>(`/comparisons/${comparisonId}/retry`, {}, { timeout: 120_000 });
  return response.data.data;
}

export async function fetchPending(params: { projectId?: string; department?: string; status?: string; q?: string }) {
  const response = await api.get<Envelope<ChangeRecord[]>>('/changes/pending', { params });
  return response.data.data;
}

export async function fetchApproved(params: { projectId?: string; department?: string; q?: string }) {
  const response = await api.get<Envelope<ChangeRecord[]>>('/changes/approved', { params });
  return response.data.data;
}

export async function decideChange(changeId: string, decision: 'approve' | 'reject', comment: string) {
  const response = await api.post<Envelope<ChangeRecord>>(`/changes/${changeId}/${decision}`, { comment });
  return response.data.data;
}

export async function fetchHistory(changeId: string) {
  const response = await api.get<Envelope<DecisionRecord[]>>(`/changes/${changeId}/history`);
  return response.data.data;
}

export async function fetchNotifications(unread: boolean) {
  const response = await api.get<Envelope<AppNotification[]>>('/notifications', {
    params: unread ? { unread: 'true' } : {},
  });
  return { items: response.data.data, unreadCount: response.data.meta?.unreadCount ?? 0 };
}

export async function markNotificationRead(notificationId: string) {
  const response = await api.patch<Envelope<AppNotification>>(`/notifications/${notificationId}/read`);
  return response.data.data;
}

export async function fetchOrganisation() {
  const response = await api.get<Envelope<Organisation>>('/organisation');
  return response.data.data;
}

export async function updateOrganisation(input: {
  name: string;
  logo: string;
  primaryColor: string;
  approvalSettings: { requireCommentOnReject: boolean; notifyDepartmentsOnApproval: boolean };
}) {
  const response = await api.patch<Envelope<Organisation>>('/organisation/settings', input);
  return response.data.data;
}
