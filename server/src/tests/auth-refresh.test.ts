import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app';
import { getEnv } from '../config/env';
import { bearer, createOrganisation } from './helpers';

describe('refresh tokens', () => {
  it('issues a new access token when the current one has ended', async () => {
    const alpha = await createOrganisation('Organisation Alpha', 'alpha', '#0E2744');
    const created = await request(app).post('/api/auth/signup').send({
      name: 'New Designer',
      email: 'refresh.designer@example.com',
      password: 'Welcome1',
      role: 'DESIGNER',
      organisationId: alpha._id.toString(),
    });

    expect(created.status).toBe(201);
    const { refreshToken, user } = created.body.data as { refreshToken: string; user: { id: string } };
    expect(refreshToken).toEqual(expect.any(String));

    const expired = jwt.sign(
      { sub: user.id, typ: 'access', exp: Math.floor(Date.now() / 1000) - 60 },
      getEnv().JWT_SECRET,
    );
    const rejected = await request(app).get('/api/auth/me').set(bearer(expired));
    expect(rejected.status).toBe(401);

    const refreshed = await request(app).post('/api/auth/refresh').send({ refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.token).toEqual(expect.any(String));
    expect(refreshed.body.data.refreshToken).toBe(refreshToken);

    const profile = await request(app).get('/api/auth/me').set(bearer(refreshed.body.data.token));
    expect(profile.status).toBe(200);
    expect(profile.body.data.user.email).toBe('refresh.designer@example.com');

    const refreshAsAccess = await request(app).get('/api/auth/me').set(bearer(refreshToken));
    expect(refreshAsAccess.status).toBe(401);

    const loggedOut = await request(app).post('/api/auth/logout').send({ refreshToken });
    expect(loggedOut.status).toBe(200);

    const afterLogout = await request(app).post('/api/auth/refresh').send({ refreshToken });
    expect(afterLogout.status).toBe(401);
  });
});
