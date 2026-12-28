export const MAKER = 'Soubhik Biswas';

// The maker's name in the last line: a link to their profile, or plain bold text while no address is set.
export function Maker({ url, label }: { url: string; label: string }) {
  if (!url) return <strong className="font-semibold text-ink">{MAKER}</strong>;
  return (
    <a
      className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4"
      href={url}
      rel="noopener me"
      target="_blank"
      aria-label={label}
    >
      {MAKER}
    </a>
  );
}
