export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeText(value: string) {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function textContains(haystack: string, needle: string) {
  const normalizedNeedle = normalizeText(needle);
  if (!normalizedNeedle) return false;
  return normalizeText(haystack).includes(normalizedNeedle);
}

export function safeFileName(name: string) {
  const base = name.split(/[/\\]/).pop() ?? 'document.txt';
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
  return cleaned || 'document.txt';
}

export function iso(value: Date | string) {
  return new Date(value).toISOString();
}
