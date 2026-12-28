const pad = (n: number) => String(n).padStart(2, '0');

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86_400);
  const h = Math.floor((total % 86_400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = pad(total % 60);
  if (days > 0) return `${String(days)}d ${pad(h)}:${pad(m)}:${sec}`;
  return h > 0 ? `${String(h)}:${pad(m)}:${sec}` : `${String(m)}:${sec}`;
}

// "38 min" or "1 h 20 min". The tool's own helper would bring its whole wake engine into the frame.
export function shortLeft(ms: number, min: string, hour: string): string {
  const total = Math.max(ms > 0 ? 1 : 0, Math.round(ms / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${String(m)} ${min}`;
  return m === 0 ? `${String(h)} ${hour}` : `${String(h)} ${hour} ${String(m)} ${min}`;
}
