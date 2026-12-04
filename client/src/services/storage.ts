export const TOKEN_KEY = 'pcd.v1.token';
export const REFRESH_KEY = 'pcd.v1.refresh';

export function readToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function readRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function writeToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function writeSession(accessToken: string, refreshToken: string) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function hasSession() {
  return Boolean(readToken() || readRefreshToken());
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}
