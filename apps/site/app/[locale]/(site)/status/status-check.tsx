'use client';

import { Check, LoaderCircle, Pause, RotateCcw, X, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatFullDateTime, formatTime } from '@/lib/format';
import { useToolSettings } from '@/lib/tool/settings';

type TResult = 'checking' | 'ok' | 'silent' | 'offline';
const TIMEOUT_MS = 8000;
// A check that answers at once would flash its own label.
const SHOW_MS = 400;

export interface IStatusLabels {
  h1: string;
  lead: string;
  silentH1: string;
  offlineH1: string;
  checked: string;
  checking: string;
  now: string;
  end: string | null;
  timer: { name: string; note: string };
  site: { name: string; note: string; silentNote: string; offlineNote: string };
  working: string;
  paused: string;
  silent: string;
  unknown: string;
  open: string;
  again: string;
}

const online = (): boolean => navigator.onLine;

async function ask(): Promise<TResult> {
  if (!online()) return 'offline';
  try {
    const res = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = (await res.json()) as { ok?: unknown };
    return res.ok && body.ok === true ? 'ok' : 'silent';
  } catch {
    return online() ? 'silent' : 'offline';
  }
}

function Part({
  icon: Icon,
  name,
  note,
  state,
  busy = false,
}: {
  icon: LucideIcon;
  name: string;
  note: string;
  state: string;
  busy?: boolean;
}) {
  return (
    <li className="flex min-h-18 items-center gap-4 border-t-[1.5px] border-edge py-3 leading-[1.35] last:border-b-[1.5px]">
      <Icon
        className={busy ? 'size-6 flex-none animate-spinner' : 'size-6 flex-none'}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="grid min-w-0 flex-1">
        <b className="type-subhead">{name}</b>
        <span className="type-small text-ink-2">{note}</span>
      </div>
      <span className="font-semibold">{state}</span>
    </li>
  );
}

// Asks the site's own health address when the page opens and again on request, and says when it last asked.
export function StatusCheck({ labels, openHref }: { labels: IStatusLabels; openHref: string }) {
  const [result, setResult] = useState<TResult>('checking');
  const [at, setAt] = useState<number | null>(null);
  const alive = useRef(true);
  const { h12 } = useToolSettings();
  const fmt = h12 ? 12 : 24;

  const check = useCallback(async () => {
    const [next] = await Promise.all([ask(), new Promise((done) => window.setTimeout(done, SHOW_MS))]);
    if (!alive.current) return;
    setResult(next);
    setAt(Date.now());
  }, []);

  useEffect(() => {
    alive.current = true;
    void check();
    return () => {
      alive.current = false;
    };
  }, [check]);

  const busy = result === 'checking';
  const down = labels.end !== null;
  const site: { icon: LucideIcon; note: string; state: string } = busy
    ? { icon: LoaderCircle, note: labels.site.note, state: labels.checking }
    : result === 'offline'
      ? { icon: X, note: labels.site.offlineNote, state: labels.unknown }
      : result === 'silent'
        ? { icon: X, note: labels.site.silentNote, state: labels.silent }
        : down
          ? { icon: Pause, note: labels.site.note, state: labels.paused }
          : { icon: Check, note: labels.site.note, state: labels.working };
  const h1 = down || busy || result === 'ok' ? labels.h1 : result === 'offline' ? labels.offlineH1 : labels.silentH1;

  return (
    <div className="max-w-[860px] pt-6 pb-14">
      <h1 className="m-0 type-title">{h1}</h1>
      {down && <p className="m-0 mt-3 at-lead">{labels.lead}</p>}
      <p role="status" className="m-0 mt-3 min-h-[1.55em] text-ink-2">
        {busy || at === null ? labels.checking : labels.checked.replace('{time}', formatFullDateTime(at, 'en', fmt))}
      </p>
      {down && (
        <div className="mt-8">
          <div aria-hidden="true" className="relative h-3 rounded-[6px] inset-ring-[1.5px] inset-ring-ink">
            <i className="absolute start-0 -top-1 h-5 w-1.5 rounded-[3px] bg-ink" />
          </div>
          <p className="m-0 mt-3 flex justify-between gap-4 type-small">
            <b className="font-semibold">
              {labels.now.replace('{time}', at === null ? '…' : formatTime(at, 'en', fmt))}
            </b>
            <span className="text-end">{labels.end}</span>
          </p>
        </div>
      )}
      <ul role="list" className="m-0 my-8 list-none p-0">
        <Part icon={Check} name={labels.timer.name} note={labels.timer.note} state={labels.working} />
        <Part icon={site.icon} name={labels.site.name} note={site.note} state={site.state} busy={busy} />
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="md" className="w-full min-[600px]:w-auto">
          <a href={openHref}>{labels.open}</a>
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="w-full min-[600px]:w-auto"
          loading={busy}
          onClick={() => {
            setResult('checking');
            void check();
          }}
        >
          <RotateCcw aria-hidden="true" />
          {labels.again}
        </Button>
      </div>
    </div>
  );
}
