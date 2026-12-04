import { Approval } from '../models/Approval';
import { ChangeComparison } from '../models/ChangeComparison';
import { DetectedChange } from '../models/DetectedChange';
import { DocumentVersion } from '../models/DocumentVersion';
import { Project } from '../models/Project';
import type { AuthUser } from '../types/auth';
import { iso } from '../utils/text';
import { departmentQuery } from './departmentRelevance';
import { listNotifications } from './notificationService';
import { listProjects } from './projectService';

interface Activity {
  id: string;
  kind: 'UPLOAD' | 'COMPARISON' | 'DECISION' | 'APPROVED_CHANGE';
  title: string;
  detail: string;
  at: string;
}

export async function dashboard(user: AuthUser) {
  const organisationId = user.organisationId;
  const restricted = user.role === 'MARKETING' || user.role === 'SALES';
  const approvedFilter = restricted
    ? { organisationId, status: 'APPROVED' as const, ...departmentQuery(user.role === 'MARKETING' ? 'MARKETING' : 'SALES') }
    : { organisationId, status: 'APPROVED' as const };

  const [projectCount, documentVersionCount, pendingReviewCount, approvedChangeCount, projects, notes] = await Promise.all([
    Project.countDocuments({ organisationId }),
    DocumentVersion.countDocuments({ organisationId }),
    restricted ? Promise.resolve(0) : DetectedChange.countDocuments({ organisationId, status: 'PENDING' }),
    DetectedChange.countDocuments(approvedFilter),
    listProjects(user),
    listNotifications(user, false),
  ]);

  const activity: Activity[] = [];

  if (restricted) {
    const approved = await DetectedChange.find(approvedFilter).sort({ updatedAt: -1 }).limit(6).lean();
    const projectNames = new Map(projects.map((project) => [project.id, project.name]));
    for (const change of approved) {
      activity.push({
        id: change._id.toString(),
        kind: 'APPROVED_CHANGE',
        title: change.fieldName,
        detail: `${projectNames.get(change.projectId.toString()) ?? 'Project'} · ${change.suggestedAction}`,
        at: iso(change.updatedAt),
      });
    }
  } else {
    const [versions, comparisons, approvals] = await Promise.all([
      DocumentVersion.find({ organisationId }).sort({ uploadedAt: -1 }).limit(4).lean(),
      ChangeComparison.find({ organisationId }).sort({ createdAt: -1 }).limit(4).lean(),
      Approval.find({ organisationId }).sort({ decidedAt: -1 }).limit(4).lean(),
    ]);
    const projectNames = new Map(projects.map((project) => [project.id, project.name]));
    for (const version of versions) {
      activity.push({
        id: version._id.toString(),
        kind: 'UPLOAD',
        title: `Version ${version.versionNumber} uploaded`,
        detail: projectNames.get(version.projectId.toString()) ?? 'Project',
        at: iso(version.uploadedAt),
      });
    }
    for (const comparison of comparisons) {
      activity.push({
        id: comparison._id.toString(),
        kind: 'COMPARISON',
        title: `Comparison ${comparison.status.toLowerCase()}`,
        detail: projectNames.get(comparison.projectId.toString()) ?? 'Project',
        at: iso(comparison.createdAt),
      });
    }
    for (const approval of approvals) {
      activity.push({
        id: approval._id.toString(),
        kind: 'DECISION',
        title: approval.decision === 'APPROVED' ? 'Change approved' : 'Change rejected',
        detail: approval.comment || (projectNames.get(approval.projectId.toString()) ?? 'Project'),
        at: iso(approval.decidedAt),
      });
    }
    activity.sort((left, right) => right.at.localeCompare(left.at));
  }

  return {
    projectCount,
    documentVersionCount,
    pendingReviewCount: restricted ? null : pendingReviewCount,
    approvedChangeCount,
    unreadNotificationCount: notes.unreadCount,
    projects: projects.slice(0, 6),
    recentActivity: activity.slice(0, 8),
    recentNotifications: notes.items.slice(0, 5),
  };
}
