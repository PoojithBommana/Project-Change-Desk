import jwt, { type JwtPayload } from 'jsonwebtoken';
import { getEnv } from '../config/env';

const ACCESS_TTL = '30m';
const REFRESH_TTL = '30d';

interface SessionPayload extends JwtPayload {
  typ?: 'access' | 'refresh';
  jti?: string;
}

function readPayload(token: string) {
  const decoded = jwt.verify(token, getEnv().JWT_SECRET);
  if (typeof decoded === 'string' || !decoded.sub) throw new Error('invalid token');
  return decoded as SessionPayload;
}

export function signAccessToken(userId: string) {
  return jwt.sign({ sub: userId, typ: 'access' }, getEnv().JWT_SECRET, { expiresIn: ACCESS_TTL });
}

export function signRefreshToken(userId: string, jti: string) {
  return jwt.sign({ sub: userId, typ: 'refresh', jti }, getEnv().JWT_SECRET, { expiresIn: REFRESH_TTL });
}

export function readAccessUserId(token: string) {
  const payload = readPayload(token);
  if (payload.typ === 'refresh') throw new Error('refresh token');
  return payload.sub as string;
}

export function readRefreshPayload(token: string) {
  const payload = readPayload(token);
  if (payload.typ !== 'refresh' || !payload.jti) throw new Error('invalid refresh token');
  return { userId: payload.sub as string, jti: payload.jti };
}
