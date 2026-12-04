import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { DocumentVersion } from '../models/DocumentVersion';
import { Project } from '../models/Project';
import { bearer, createOrganisation, createProject, createUser, loginAs } from './helpers';

describe('project deletion', () => {
  it('lets a designer delete a project in their organisation and removes its briefs', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');
    const beta = await createOrganisation('Organisation Beta', 'beta', '#1F4D3A');
    const designer = await createUser(alpha._id, 'DESIGNER', 'alpha.designer@example.com', 'Alpha Designer');
    await createUser(alpha._id, 'REVIEWER', 'alpha.reviewer@example.com', 'Alpha Reviewer');
    await createUser(beta._id, 'DESIGNER', 'beta.designer@example.com', 'Beta Designer');
    const project = await createProject(alpha._id, designer._id, 'Cedar Heights', 'CH-001');
    const kept = await createProject(beta._id, designer._id, 'Maple Court', 'MC-001');

    const designerToken = await loginAs('alpha.designer@example.com');
    const reviewerToken = await loginAs('alpha.reviewer@example.com');
    const betaToken = await loginAs('beta.designer@example.com');

    const upload = await request(app)
      .post(`/api/projects/${project._id.toString()}/documents`)
      .set(bearer(designerToken))
      .attach('file', Buffer.from('Entrance facade: limestone.\n'), {
        filename: 'brief.txt',
        contentType: 'text/plain',
      });
    expect(upload.status).toBe(201);

    const reviewerDelete = await request(app).delete(`/api/projects/${project._id.toString()}`).set(bearer(reviewerToken));
    expect(reviewerDelete.status).toBe(403);

    const betaDelete = await request(app).delete(`/api/projects/${project._id.toString()}`).set(bearer(betaToken));
    expect(betaDelete.status).toBe(404);

    const deleted = await request(app).delete(`/api/projects/${project._id.toString()}`).set(bearer(designerToken));
    expect(deleted.status).toBe(200);
    expect(deleted.body.data.id).toBe(project._id.toString());

    const missing = await request(app).get(`/api/projects/${project._id.toString()}`).set(bearer(designerToken));
    expect(missing.status).toBe(404);
    expect(await DocumentVersion.countDocuments({ projectId: project._id })).toBe(0);
    expect(await Project.countDocuments({ _id: kept._id })).toBe(1);
  });
});
