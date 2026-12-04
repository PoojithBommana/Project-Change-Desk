export type Role = 'DESIGNER' | 'REVIEWER' | 'MARKETING' | 'SALES';
export type Department = 'MARKETING' | 'SALES';
export type ImpactType = 'EXPLICIT' | 'INFERRED' | 'UNCERTAIN';
export type ChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ComparisonStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface Organisation {
  id: string;
  name: string;
  slug: string;
  logo: string;
  primaryColor: string;
  approvalSettings: {
    requireCommentOnReject: boolean;
    notifyDepartmentsOnApproval: boolean;
  };
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organisationId: string;
  isActive: boolean;
}

export interface ProjectSummary {
  id: string;
  name: string;
  projectCode: string;
  description: string;
  createdBy: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
  versionCount: number;
  latestUploadAt: string | null;
  pendingChangeCount: number;
  status: string;
}

export interface DocumentVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  originalFileName: string;
  mimeType: string;
  uploadedBy: { id: string; name: string };
  uploadedAt: string;
  processingStatus: string;
  originalContent?: string;
}

export interface ChangeRecord {
  id: string;
  comparisonId: string;
  projectId: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  oldEvidence: string;
  newEvidence: string;
  affectedDepartments: Department[];
  suggestedAction: string;
  likelyEffect?: string;
  impactType: ImpactType;
  confidence: number;
  status: ChangeStatus;
  createdAt: string;
  project?: { id: string; name: string; projectCode: string } | null;
  approval?: {
    id: string;
    decision: 'APPROVED' | 'REJECTED';
    comment: string;
    decidedAt: string;
    reviewerName: string;
  } | null;
}

export interface ComparisonSummary {
  id: string;
  status: ComparisonStatus;
  engine: 'MODEL' | 'DEVELOPMENT_DIFF';
  errorMessage: string | null;
  createdAt: string;
  oldVersionNumber: number | null;
  newVersionNumber: number | null;
  changeCount: number;
}

export interface ComparisonView {
  id: string;
  projectId: string;
  status: ComparisonStatus;
  engine: 'MODEL' | 'DEVELOPMENT_DIFF';
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; projectCode: string };
  oldVersion: DocumentVersion;
  newVersion: DocumentVersion;
  changes: ChangeRecord[];
}

export interface AppNotification {
  id: string;
  projectId: string;
  detectedChangeId: string;
  targetDepartment: Department | null;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardData {
  projectCount: number;
  documentVersionCount: number;
  pendingReviewCount: number | null;
  approvedChangeCount: number;
  unreadNotificationCount: number;
  projects: ProjectSummary[];
  recentActivity: Array<{ id: string; kind: string; title: string; detail: string; at: string }>;
  recentNotifications: AppNotification[];
}

export interface DecisionRecord {
  id: string;
  decision: 'APPROVED' | 'REJECTED';
  comment: string;
  decidedAt: string;
  reviewer: { id: string; name: string };
}
