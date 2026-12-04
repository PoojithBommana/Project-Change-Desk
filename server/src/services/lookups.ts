import { User } from '../models/User';
import { Project } from '../models/Project';

export async function userNames(organisationId: string, ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map<string, string>();
  const users = await User.find({ organisationId, _id: { $in: unique } }).select('name').lean();
  return new Map(users.map((user) => [user._id.toString(), user.name]));
}

export async function projectSummaries(organisationId: string, ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map<string, { id: string; name: string; projectCode: string }>();
  const projects = await Project.find({ organisationId, _id: { $in: unique } }).select('name projectCode').lean();
  return new Map(
    projects.map((project) => [
      project._id.toString(),
      { id: project._id.toString(), name: project.name, projectCode: project.projectCode },
    ]),
  );
}
