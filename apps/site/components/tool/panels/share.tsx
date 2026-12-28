'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Share, ShieldCheck } from 'lucide-react';
import { WindowLight } from '@/components/daylight/window-light';
import { Face } from '@/components/face';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { shareLink } from '@/lib/tool/share';
import { useGlance } from '../context';
import { LIST, SwapLabel, SwitchRow, usePanelText } from './rows';
import { PanelFoot } from './shell';

const COPIED_MS = 2000;
const FOOT_BTN = 'h-auto min-h-14 min-w-0 px-3 py-2 leading-[1.15] whitespace-normal';

// A length without a preset of its own travels in minutes, so the link always opens on the length shown here.
function setupLink(origin: string, setup: Parameters<typeof shareLink>[1]): string {
  const url = new URL(shareLink(origin, setup));
  if (setup.length && !url.searchParams.has('preset')) {
    url.searchParams.set('preset', 'custom');
    url.searchParams.set('minutes', String(Math.max(1, Math.round(setup.totalSec / 60))));
  }
  return url.toString();
}

export function SharePanel() {
  const g = useGlance();
  const { t, settings, total } = g;
  const p = usePanelText();
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [look, setLook] = useState(true);
  const [length, setLength] = useState(true);
  const [start, setStart] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => {
      setCopied(false);
    }, COPIED_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [copied]);
  const url = setupLink(window.location.origin, {
    face: g.face,
    vibe: settings.vibe,
    totalSec: total,
    look,
    length,
    start,
  });
  const nav: Partial<Pick<Navigator, 'share' | 'clipboard'>> = navigator;
  const canShare = typeof nav.share === 'function';
  const copy = () => {
    // Where the browser refuses the clipboard, the link is selected, ready to be copied by hand.
    const byHand = () => {
      field.current?.focus();
      field.current?.select();
    };
    if (!nav.clipboard) {
      byHand();
      return;
    }
    nav.clipboard.writeText(url).then(() => {
      setCopied(true);
    }, byHand);
  };
  const lengthName = !length ? p('share.noLength') : total ? g.durLong(total) : t('set.noEndCap');
  return (
    <>
      <div className="relative mt-2 flex min-h-38 items-center justify-between gap-3 overflow-hidden rounded-control bg-linear-100 from-wall to-wall-hi px-5 py-4 [--light-bar:10px] [--light-pane:90px] [--light-soft:1.5px] [--w:460px]">
        <WindowLight p={0.5} className={look && settings.vibe !== 'calm' ? `vibe-${settings.vibe}` : undefined} />
        <div className="relative min-w-0 flex-1 leading-[1.35]">
          <p className="m-0 type-lead leading-[1.35]">{lengthName}</p>
          {look ? (
            <>
              <p className="m-0 leading-[1.35]">{g.faceName(g.face)}</p>
              <p className="m-0 leading-[1.35]">{t(`vibe.${settings.vibe}.n`)}</p>
            </>
          ) : (
            <p className="m-0 leading-[1.35]">{p('share.own')}</p>
          )}
        </div>
        <span aria-hidden="true" className="relative flex-none">
          <Face
            face={look ? g.face : 'ring'}
            theme={g.faceTheme}
            state="running"
            remain={2292}
            total={3600}
            nowSec={39828}
            size={148}
            bare
            motion="off"
          />
        </span>
      </div>
      <p className="m-0 my-2 type-small text-ink-2">{start ? p('share.seeStarts') : p('share.see')}</p>
      <div className={LIST}>
        <SwitchRow title={t('share.look')} desc={t('share.lookD')} checked={look} onChange={setLook} />
        <SwitchRow
          title={t('share.length')}
          desc={total ? p('share.lengthD', { dur: g.durLong(total) }) : p('share.lengthOpen')}
          checked={length}
          onChange={setLength}
        />
        <SwitchRow
          title={t('share.start')}
          desc={start ? p('share.startOn') : p('share.startOff')}
          checked={start}
          onChange={setStart}
        />
      </div>
      <label htmlFor={`${id}-link`} className="mt-4 mb-1.5 block type-small font-semibold">
        {t('share.link')}
      </label>
      <Input
        ref={field}
        id={`${id}-link`}
        type="text"
        readOnly
        dir="ltr"
        value={url.replace(/^https?:\/\//u, '')}
        aria-describedby={`${id}-note`}
      />
      <p id={`${id}-note`} className="m-0 mt-1.5 flex gap-2 type-small text-ink-2">
        <ShieldCheck className="mt-0.5 size-[18px] flex-none" strokeWidth={1.75} aria-hidden="true" />
        {p('share.note')}
      </p>
      <span role="status" className="sr-only">
        {copied ? p('share.copied') : ''}
      </span>
      <PanelFoot>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(148px,1fr))] gap-2">
          {canShare ? (
            <Button
              variant="secondary"
              size="md"
              className={FOOT_BTN}
              onClick={() => {
                // Closing the share menu rejects as well, and that is not a fault.
                nav.share?.({ title: 'AwakeTab', url }).catch(() => undefined);
              }}
            >
              <Share className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {p('share.app')}
            </Button>
          ) : null}
          <Button variant="secondary" size="md" className={FOOT_BTN} onClick={copy}>
            <SwapLabel
              on={copied}
              from={
                <>
                  <Copy className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  {t('share.copyLink')}
                </>
              }
              to={
                <>
                  <Check className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  {p('share.copied')}
                </>
              }
            />
          </Button>
        </div>
      </PanelFoot>
    </>
  );
}
