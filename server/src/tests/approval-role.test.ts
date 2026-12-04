import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { DetectedChange } from '../models/DetectedChange';
import { bearer, createOrganisation, createPendingChange, createProject, createUser, loginAs } from './helpers';

describe('role-based approval', () => {
  it('returns 403 when a designer tries to approve a pending change', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');
    const designer = await createUser(alpha._id, 'DESIGNER', 'alpha.designer@example.com', 'Alpha Designer');
    const project = await createProject(alpha._id, designer._id, 'Cedar Heights', 'CH-001');
    const change = await createPendingChange({
      organisationId: alpha._id,
      projectId: project._id,
      createdBy: designer._id,
    });

    const token = await loginAs('alpha.designer@example.com');
    const response = await request(app)
      .post(`/api/changes/${change._id.toString()}/approve`)
      .set(bearer(token))
      .send({ comment: 'Ship it' });

    expect(response.status).toBe(403);
    const stored = await DetectedChange.findById(change._id);
    expect(stored?.status).toBe('PENDING');

    const pending = await request(app).get('/api/changes/pending').set(bearer(token));
    expect(pending.status).toBe(200);
    expect(pending.body.data.map((item: { id: string }) => item.id)).toContain(change._id.toString());
  });

  it('returns 404 when Beta tries to approve an Alpha change', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');
    const beta = await createOrganisation('Organisation Beta', 'beta', '#1F4D3A');
    const designer = await createUser(alpha._id, 'DESIGNER', 'alpha.designer@example.com', 'Alpha Designer');
    await createUser(beta._id, 'REVIEWER', 'beta.reviewer@example.com', 'Beta Reviewer');
    const project = await createProject(alpha._id, designer._id, 'Cedar Heights', 'CH-001');
    const change = await createPendingChange({
      organisationId: alpha._id,
      projectId: project._id,
      createdBy: designer._id,
    });

    const token = await loginAs('beta.reviewer@example.com');
    const response = await request(app)
      .post(`/api/changes/${change._id.toString()}/approve`)
      .set(bearer(token))
      .send({ comment: 'Not my organisation' });

    expect(response.status).toBe(404);
    const stored = await DetectedChange.findById(change._id);
    expect(stored?.status).toBe('PENDING');
  });
});
