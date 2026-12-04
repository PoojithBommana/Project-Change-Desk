export function DocumentPane({ title, text, evidences }: { title: string; text: string; evidences: string[] }) {
  const lines = text.split(/\r?\n/);
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-navy">{title}</h3>
      <div className="max-h-80 overflow-auto rounded-xl border border-line bg-mist font-mono text-[13px] leading-6">
        {lines.map((line, index) => {
          const trimmed = line.trim();
          const marked = Boolean(trimmed) && evidences.some((evidence) => evidence.includes(trimmed) || trimmed.includes(evidence.trim()));
          return (
            <p key={`${index}-${line}`} className={marked ? 'bg-amber-100/90 px-4' : 'px-4'}>
              {line || ' '}
            </p>
          );
        })}
      </div>
    </div>
  );
}
