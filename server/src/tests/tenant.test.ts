import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { bearer, createOrganisation, createProject, createUser, loginAs } from './helpers';

describe('tenant isolation', () => {
  it('denies Beta access to Alpha projects and documents', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');
    const beta = await createOrganisation('Organisation Beta', 'beta', '#1F4D3A');
    const designer = await createUser(alpha._id, 'DESIGNER', 'alpha.designer@example.com', 'Alpha Designer');
    await createUser(beta._id, 'REVIEWER', 'beta.reviewer@example.com', 'Beta Reviewer');
    await createUser(alpha._id, 'MARKETING', 'alpha.marketing@example.com', 'Alpha Marketing');
    await createProject(alpha._id, designer._id, 'Cedar Heights', 'CH-001');

    const designerToken = await loginAs('alpha.designer@example.com');
    const betaToken = await loginAs('beta.reviewer@example.com');
    const marketingToken = await loginAs('alpha.marketing@example.com');

    const projects = await request(app).get('/api/projects').set(bearer(designerToken));
    const projectId = projects.body.data[0].id as string;

    const upload = await request(app)
      .post(`/api/projects/${projectId}/documents`)
      .set(bearer(designerToken))
      .attach('file', Buffer.from('Entrance facade: limestone.\n'), {
        filename: 'brief.txt',
        contentType: 'text/plain',
      });
    expect(upload.status).toBe(201);
    expect(upload.body.data.versionNumber).toBe(1);

    const second = await request(app)
      .post(`/api/projects/${projectId}/documents`)
      .set(bearer(designerToken))
      .attach('file', Buffer.from('Entrance facade: terracotta.\n'), {
        filename: 'brief-v2.txt',
        contentType: 'text/plain',
      });
    expect(second.status).toBe(201);
    expect(second.body.data.versionNumber).toBe(2);

    const betaProject = await request(app).get(`/api/projects/${projectId}`).set(bearer(betaToken));
    expect(betaProject.status).toBe(404);

    const betaList = await request(app).get('/api/projects').set(bearer(betaToken));
    expect(betaList.body.data).toEqual([]);

    const betaDocument = await request(app)
      .get(`/api/projects/${projectId}/documents/${upload.body.data.id}`)
      .set(bearer(betaToken));
    expect(betaDocument.status).toBe(404);

    const marketingDocument = await request(app)
      .get(`/api/projects/${projectId}/documents/${upload.body.data.id}`)
      .set(bearer(marketingToken));
    expect(marketingDocument.status).toBe(403);

    const original = await request(app)
      .get(`/api/projects/${projectId}/documents/${upload.body.data.id}`)
      .set(bearer(designerToken));
    expect(original.status).toBe(200);
    expect(original.body.data.originalContent).toContain('limestone');
  });
});
