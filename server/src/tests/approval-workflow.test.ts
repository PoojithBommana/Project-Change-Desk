import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { bearer, createOrganisation, createPendingChange, createProject, createUser, loginAs } from './helpers';

describe('approval workflow', () => {
  it('approves a change, records history, and notifies the affected department', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');
    const designer = await createUser(alpha._id, 'DESIGNER', 'alpha.designer@example.com', 'Alpha Designer');
    await createUser(alpha._id, 'REVIEWER', 'alpha.reviewer@example.com', 'Alpha Reviewer');
    await createUser(alpha._id, 'MARKETING', 'alpha.marketing@example.com', 'Alpha Marketing');
    const project = await createProject(alpha._id, designer._id, 'Cedar Heights', 'CH-001');
    const change = await createPendingChange({
      organisationId: alpha._id,
      projectId: project._id,
      createdBy: designer._id,
      departments: ['MARKETING'],
      fieldName: 'Entrance facade',
    });
    const rejected = await createPendingChange({
      organisationId: alpha._id,
      projectId: project._id,
      createdBy: designer._id,
      departments: ['SALES'],
      fieldName: 'Clubhouse area',
    });

    const reviewerToken = await loginAs('alpha.reviewer@example.com');
    const approved = await request(app)
      .post(`/api/changes/${change._id.toString()}/approve`)
      .set(bearer(reviewerToken))
      .send({ comment: 'Update the brochure image.' });

    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('APPROVED');
    expect(approved.body.data.approval.decision).toBe('APPROVED');

    const history = await request(app).get(`/api/changes/${change._id.toString()}/history`).set(bearer(reviewerToken));
    expect(history.status).toBe(200);
    expect(history.body.data).toHaveLength(1);
    expect(history.body.data[0].decision).toBe('APPROVED');
    expect(history.body.data[0].comment).toBe('Update the brochure image.');

    const rejection = await request(app)
      .post(`/api/changes/${rejected._id.toString()}/reject`)
      .set(bearer(reviewerToken))
      .send({ comment: 'Hold the area figure.' });
    expect(rejection.status).toBe(200);
    expect(rejection.body.data.status).toBe('REJECTED');

    const marketingToken = await loginAs('alpha.marketing@example.com');
    const notes = await request(app).get('/api/notifications').set(bearer(marketingToken));
    expect(notes.status).toBe(200);
    expect(notes.body.data.some((note: { detectedChangeId: string }) => note.detectedChangeId === change._id.toString())).toBe(true);
    expect(notes.body.data.some((note: { detectedChangeId: string }) => note.detectedChangeId === rejected._id.toString())).toBe(false);

    const designerToken = await loginAs('alpha.designer@example.com');
    const designerNotes = await request(app).get('/api/notifications').set(bearer(designerToken));
    expect(designerNotes.status).toBe(200);
    expect(designerNotes.body.data.some((note: { detectedChangeId: string; title: string }) => note.detectedChangeId === change._id.toString() && note.title.startsWith('Reviewer approved'))).toBe(true);
    expect(designerNotes.body.data.some((note: { detectedChangeId: string }) => note.detectedChangeId === rejected._id.toString())).toBe(false);

    const feed = await request(app).get('/api/changes/approved').set(bearer(marketingToken));
    const ids = feed.body.data.map((item: { id: string }) => item.id);
    expect(ids).toContain(change._id.toString());
    expect(ids).not.toContain(rejected._id.toString());

    const pending = await request(app).get('/api/changes/pending').set(bearer(reviewerToken));
    const pendingIds = pending.body.data.map((item: { id: string }) => item.id);
    expect(pendingIds).not.toContain(change._id.toString());
    expect(pendingIds).not.toContain(rejected._id.toString());
  });
});
