function storageKey(userId: string) {
  return `pcd.tracked.${userId}`;
}

export function readTracked(userId: string) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '[]') as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function writeTracked(userId: string, ids: string[]) {
  localStorage.setItem(storageKey(userId), JSON.stringify(ids));
}
