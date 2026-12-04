export function formatWhen(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

const PLACEHOLDER_CONFIDENCE = new Set([0, 90, 86, 84, 78, 52]);

export function formatConfidence(value: number) {
  if (!Number.isFinite(value)) return null;
  const percent = Math.round(value * 100);
  if (PLACEHOLDER_CONFIDENCE.has(percent)) return null;
  return `${percent}% confidence`;
}

export function greeting(name: string) {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return `${part}, ${name.split(' ')[0]}`;
}
