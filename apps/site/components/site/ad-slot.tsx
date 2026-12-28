const adsEnabled = (): boolean => process.env.NEXT_PUBLIC_ADS_ENABLED === '1';

// One slot per article, after the text and never beside a button. Its size is fixed, so nothing moves when it fills
// or stays empty; it is drawn only when ads are on.
export function AdSlot({ label, empty }: { label: string; empty: string }) {
  if (!adsEnabled()) return null;
  return (
    <aside aria-label={label} className="mt-16 border-t border-line pt-6">
      <p className="m-0 mb-2 type-caption text-ink-2">{label}</p>
      <div
        data-ad-slot=""
        className="flex h-[250px] w-[300px] max-w-full items-center justify-center border border-dashed border-edge type-small text-ink-2"
      >
        {empty}
      </div>
    </aside>
  );
}
