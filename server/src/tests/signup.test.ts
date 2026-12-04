import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { createOrganisation } from './helpers';

describe('signup and login', () => {
  it('creates an account in an existing organisation and requires the matching role', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');

    const created = await request(app).post('/api/auth/signup').send({
      name: 'New Marketer',
      email: 'new.marketing@example.com',
      password: 'Welcome1',
      role: 'MARKETING',
      organisationId: alpha._id.toString(),
    });

    expect(created.status).toBe(201);
    expect(created.body.data.user.role).toBe('MARKETING');
    expect(created.body.data.user.organisationId).toBe(alpha._id.toString());
    expect(created.body.data.token).toEqual(expect.any(String));

    const wrongRole = await request(app).post('/api/auth/login').send({
      email: 'new.marketing@example.com',
      password: 'Welcome1',
      role: 'DESIGNER',
    });
    expect(wrongRole.status).toBe(401);
    expect(wrongRole.body.message).toMatch(/Marketing/);

    const signedIn = await request(app).post('/api/auth/login').send({
      email: 'new.marketing@example.com',
      password: 'Welcome1',
      role: 'MARKETING',
    });
    expect(signedIn.status).toBe(200);
    expect(signedIn.body.data.organisation.name).toBe('Organisation Alpha');
  });
});
