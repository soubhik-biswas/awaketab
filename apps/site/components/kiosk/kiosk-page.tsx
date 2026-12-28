'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Maximize, Move } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import screenfull from 'screenfull';
import { createStorage, verifyLicenseToken, type ILicenseRecord } from '@awaketab/core';
import { Face, faceName } from '@/components/face';
import { KioskScreen } from '@/components/kiosk/kiosk-screen';
import { showToast } from '@/components/product/toasts';
import { WRAP } from '@/components/site/article/frame';
import { Steps } from '@/components/site/blocks';
import { Opening } from '@/components/site/page-hero';
import { Page, Section } from '@/components/site/page-parts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatTime, formatUntil, secondsSinceMidnight } from '@/lib/format';
import { useMounted, useWindowNow } from '@/lib/surfaces/hooks';
import {
  applyKioskHash,
  cleanText,
  DRIFT_MS,
  kioskQuery,
  kioskWindow,
  KIOSK_FACES,
  KIOSK_SCREENS,
  licenceAllows,
  nightDim,
  parseKioskQuery,
  type IKioskConfig,
  type IKioskSchedule,
  type TKioskScreen,
} from '@/lib/surfaces/kiosk';
import { surfaceView, type ISurfaceView } from '@/lib/surfaces/session';
import { useToolSettings } from '@/lib/tool/settings';
import { cn } from '@/lib/utils';
import { isLive, useWake, wake } from '@/lib/wake';

const TEXT_MAX = 80;
const TEXTS = ['kicker', 'msg', 'line'] as const;
const PLANS = ['always', 'weekdays', 'everyday'] as const;
type TPlan = (typeof PLANS)[number];
// Black first: it is what a wall starts with.
const SCREENS: readonly TKioskScreen[] = [...KIOSK_SCREENS].reverse();

type THours = Pick<IKioskSchedule, 'from' | 'to'>;

function wallToday(wall: string, now: number): number {
  const [h, m] = wall.split(':').map(Number);
  const d = new Date(now);
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d.getTime();
}

// What the preview draws: the wall as it will run, counting down to the end of the schedule's window.
function previewView(schedule: IKioskSchedule | null, now: number): ISurfaceView {
  const w = kioskWindow(schedule, now);
  const length = schedule
    ? ((wallToday(schedule.to, now) - wallToday(schedule.from, now)) / 1000 + 86_400) % 86_400 || 86_400
    : 0;
  const remain = w.inside && w.end !== null ? Math.ceil((w.end - now) / 1000) : length;
  return {
    wake: 'running',
    face: 'running',
    label: 'awake',
    tone: 'lamp',
    solid: true,
    live: true,
    awake: true,
    canExtend: false,
    remain,
    total: Math.max(remain, length),
    indef: schedule === null,
    nowSec: secondsSinceMidnight(now),
    endsAt: null,
    until: null,
    endedAt: null,
  };
}

// Keeps the screen awake inside the schedule's window and lets it sleep outside it, while the wall runs; it checks
// again every half minute and whenever the session changes.
function useKioskWake(running: boolean, schedule: IKioskSchedule | null, now: number) {
  const snap = useWake();
  const minute = Math.floor(now / 30_000);
  useEffect(() => {
    if (!running) return;
    const w = kioskWindow(schedule, Date.now());
    const live = isLive(snap.state);
    if (!w.inside) {
      if (live) wake.stop();
      return;
    }
    if (w.end === null) {
      if (!live) wake.start(0);
      return;
    }
    if (!live || snap.endsAt === null || Math.abs(snap.endsAt - w.end) > 1000) wake.until(w.end);
  }, [running, schedule, minute, snap.state, snap.endsAt]);
  return snap;
}

function SetupRow({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="grid gap-4 border-t border-line py-7 first:border-t-0 min-[1000px]:grid-cols-[200px_minmax(0,1fr)] min-[1000px]:gap-x-12 min-[1000px]:gap-y-3 min-[1000px]:[&>:not(h3)]:col-start-2"
    >
      <h3 id={id} className="m-0 type-subhead min-[1000px]:row-span-2">
        {title}
      </h3>
      {children}
    </div>
  );
}

export function KioskPage() {
  const t = useTranslations('surfaces.kiosk');
  const ts = useTranslations('surfaces.kiosk.setup');
  const locale = useLocale();
  const { h12 } = useToolSettings();
  const fmt = h12 ? 12 : 24;
  const defaults = useMemo(() => ({ kicker: t('kicker'), msg: t('headline'), line: t('line') }), [t]);
  const [config, setConfig] = useState<IKioskConfig>(() => parseKioskQuery('', defaults));
  const [hours, setHours] = useState<THours>({ from: '08:00', to: '18:00' });
  const [editing, setEditing] = useState(false);
  const [running, setRunning] = useState(false);
  const [shift, setShift] = useState(0);
  const [licence, setLicence] = useState<ILicenseRecord | null>(null);
  const loaded = useRef(false);
  const setup = useRef<HTMLElement | null>(null);
  const uid = useId();
  const now = useWindowNow(null);
  // The page is prerendered at build time, so anything drawn from the clock waits for the browser.
  const live = useMounted();
  const snap = useKioskWake(running, config.schedule, now);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    const store = createStorage();
    const saved = parseKioskQuery(window.location.search, defaults);
    setConfig(saved);
    if (saved.schedule) setHours({ from: saved.schedule.from, to: saved.schedule.to });
    setLicence(store.license());
    if (new URLSearchParams(window.location.search).get('kiosk') === '1') setRunning(true);
    void applyKioskHash(
      window.location.hash,
      (token) => verifyLicenseToken(token, { deviceId: '' }),
      (record) => {
        store.writeLicense(record);
        setLicence(record);
      },
    ).then((result) => {
      if (result === 'none') return;
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      if (result === 'invalid') showToast({ id: 'kiosk-licence', tone: 'error', title: t('invalid') });
    });
  }, [defaults, t]);

  const shown = useMemo<IKioskConfig>(
    () => ({
      ...config,
      kicker: cleanText(config.kicker),
      msg: cleanText(config.msg),
      line: cleanText(config.line),
      logo: licenceAllows(licence, 'ambient.logo') ? config.logo : null,
    }),
    [config, licence],
  );

  useEffect(() => {
    if (!loaded.current) return;
    const q = kioskQuery({ ...shown, logo: config.logo }, defaults);
    const kiosk = running ? '&kiosk=1' : '';
    window.history.replaceState(null, '', `${window.location.pathname}?${q}${kiosk}`);
  }, [shown, config.logo, defaults, running]);

  useEffect(() => {
    const id = window.setInterval(() => setShift((n) => n + 1), DRIFT_MS);
    return () => window.clearInterval(id);
  }, []);

  const set = (patch: Partial<IKioskConfig>) => setConfig((c) => ({ ...c, ...patch }));
  const setText = (key: (typeof TEXTS)[number], value: string) =>
    setConfig((c) => {
      const next = { ...c };
      next[key] = value;
      return next;
    });
  const plan: TPlan = config.schedule?.days ?? 'always';
  const pickPlan = (next: TPlan) => set({ schedule: next === 'always' ? null : { days: next, ...hours } });
  const pickHours = (patch: Partial<THours>) => {
    const next = { ...hours, ...patch };
    setHours(next);
    if (config.schedule) set({ schedule: { ...config.schedule, ...next } });
  };

  const noFullScreen = () => showToast({ id: 'kiosk-full', tone: 'info', title: ts('noFull') });
  const start = () => {
    setRunning(true);
    if (screenfull.isEnabled) void screenfull.request().catch(noFullScreen);
    else noFullScreen();
  };
  const leave = useCallback(() => {
    setRunning(false);
    wake.stop();
    if (screenfull.isEnabled && screenfull.isFullscreen) void screenfull.exit();
  }, []);
  const change = () => {
    leave();
    window.requestAnimationFrame(() => setup.current?.scrollIntoView({ block: 'start' }));
  };

  const w = kioskWindow(config.schedule, now);
  const asleep =
    running && !w.inside && w.next !== null ? t('asleep', { time: formatUntil(w.next, now, { locale, fmt }) }) : null;
  const view = running ? surfaceView(snap, { locale, fmt }) : previewView(config.schedule, now);
  const clock = (wall: string) => formatTime(wallToday(wall, now), locale, fmt);
  const span = { from: clock(hours.from), to: clock(hours.to) };
  const night = { from: clock('22:00'), to: clock('06:00') };
  const full = TEXTS.some((key) => config[key].length >= TEXT_MAX);

  return (
    <Page>
      <Opening>
        <div className="grid gap-7 pt-2 pb-6 min-[1000px]:grid-cols-[340px_minmax(0,1fr)] min-[1000px]:items-center min-[1000px]:gap-16 min-[1000px]:pt-4 min-[1000px]:pb-8">
          <div>
            <h1 className="m-0 type-title">{ts('h1')}</h1>
            <p className="m-0 mt-4.5 at-lead">{ts('lead')}</p>
          </div>
          <figure className="m-0 min-w-0">
            {live ? (
              <KioskScreen config={shown} view={view} shift={shift} fmt={fmt} onLeave={() => undefined} />
            ) : (
              <div aria-hidden="true" className="aspect-video w-full rounded-control border-6 border-edge bg-wall" />
            )}
            <figcaption className="mt-2 flex items-center justify-between gap-3 type-small">
              <span>{ts('caption')}</span>
              <Button type="button" variant="ghost" onClick={() => setShift((n) => n + 1)}>
                <Move aria-hidden="true" />
                {t('shift')}
              </Button>
            </figcaption>
          </figure>
        </div>
      </Opening>

      <section ref={setup} aria-labelledby={`${uid}-setup`} className={cn('scroll-mt-6 pt-6 pb-12', WRAP)}>
        <h2 id={`${uid}-setup`} className="sr-only">
          {ts('title')}
        </h2>
        <form onSubmit={(e) => e.preventDefault()}>
          <SetupRow title={ts('face')}>
            <ToggleGroup
              type="single"
              value={config.face}
              onValueChange={(v) => {
                const face = KIOSK_FACES.find((f) => f === v);
                if (face) set({ face });
              }}
              aria-label={ts('face')}
              spacing={3}
              className="-mx-5 flex w-auto max-w-none flex-nowrap items-start overflow-x-auto px-5 py-1 min-[600px]:mx-0 min-[600px]:px-1 min-[1000px]:grid min-[1000px]:grid-cols-7 min-[1000px]:overflow-visible min-[1000px]:p-0"
            >
              {KIOSK_FACES.map((f) => (
                <ToggleGroupItem
                  key={f}
                  value={f}
                  className="group/tile w-33 flex-none flex-col items-start gap-1 rounded-panel border-0 bg-transparent p-0 text-start whitespace-normal hover:bg-transparent active:bg-transparent data-[state=on]:bg-transparent data-[state=on]:text-ink min-[1000px]:w-auto"
                >
                  <span className="relative block w-full rounded-panel border-[3px] border-transparent p-0.5 group-hover/tile:border-edge group-data-[state=on]/tile:border-ink">
                    <span
                      className={cn(
                        config.screen,
                        'flex aspect-[1.12] items-center justify-center overflow-hidden rounded-control bg-wall inset-ring inset-ring-line',
                      )}
                    >
                      {live && (
                        <Face
                          face={f}
                          theme={config.screen}
                          state="running"
                          size={104}
                          remain={1308}
                          total={3600}
                          motion="off"
                          bare
                        />
                      )}
                    </span>
                    {config.face === f && (
                      <span className="absolute -end-1 -top-1 flex size-7 items-center justify-center rounded-full bg-ink text-on-ink">
                        <Check className="size-4.5" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span className="ps-1 type-small font-medium group-data-[state=on]/tile:font-semibold">
                    {faceName(f)}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </SetupRow>

          <SetupRow title={ts('message')}>
            <div className="grid gap-4 min-[700px]:grid-cols-3">
              {TEXTS.map((key) => (
                <div key={key} className="grid content-end gap-2">
                  <Label htmlFor={`${uid}-${key}`}>{ts(`text.${key}`)}</Label>
                  <Input
                    id={`${uid}-${key}`}
                    type="text"
                    maxLength={TEXT_MAX}
                    value={config[key]}
                    aria-describedby={`${uid}-help`}
                    onChange={(e) => setText(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <p id={`${uid}-help`} role="status" className="m-0 type-small text-ink-2">
              {full ? ts('textFull') : ts('textHelp')}
            </p>
          </SetupRow>

          <SetupRow title={ts('schedule')}>
            <RadioGroup
              value={plan}
              onValueChange={(v) => {
                const next = PLANS.find((p) => p === v);
                if (next) pickPlan(next);
              }}
              aria-label={ts('schedule')}
            >
              {PLANS.map((p) => (
                <div key={p} className="flex gap-3 py-1">
                  <RadioGroupItem
                    value={p}
                    id={`${uid}-${p}`}
                    aria-describedby={`${uid}-${p}-note`}
                    className="mt-2.5"
                  />
                  <span className="grid min-w-0 pt-2 leading-[1.4]">
                    <label htmlFor={`${uid}-${p}`} className="cursor-pointer font-semibold">
                      {ts(`plan.${p}`, span)}
                    </label>
                    <span id={`${uid}-${p}-note`} className="type-small text-ink-2">
                      {ts(p === 'always' ? 'planAlways' : 'planHours')}
                    </span>
                  </span>
                </div>
              ))}
            </RadioGroup>
            <div>
              <Button
                type="button"
                variant="ghost"
                className="-ms-3"
                aria-expanded={editing}
                aria-controls={`${uid}-hours`}
                onClick={() => setEditing((on) => !on)}
              >
                <Clock aria-hidden="true" />
                {ts('hours')}
              </Button>
              <div id={`${uid}-hours`} hidden={!editing} className="mt-3 max-w-90">
                <div className="grid grid-cols-2 gap-4">
                  {(['from', 'to'] as const).map((edge) => (
                    <div key={edge} className="grid gap-2">
                      <Label htmlFor={`${uid}-${edge}`}>{ts(edge)}</Label>
                      <Input
                        id={`${uid}-${edge}`}
                        type="time"
                        value={hours[edge]}
                        onChange={(e) => {
                          const wall = e.target.value;
                          if (wall) pickHours(edge === 'from' ? { from: wall } : { to: wall });
                        }}
                      />
                    </div>
                  ))}
                </div>
                {hours.to <= hours.from && <p className="m-0 mt-2 type-small text-ink-2">{ts('overnight')}</p>}
              </div>
            </div>
          </SetupRow>

          <SetupRow title={ts('background')}>
            <ToggleGroup
              type="single"
              variant="segment"
              value={config.screen}
              onValueChange={(v) => {
                const screen = SCREENS.find((id) => id === v);
                if (screen) set({ screen });
              }}
              aria-label={ts('background')}
              className="w-full max-w-110"
            >
              {SCREENS.map((id) => (
                <ToggleGroupItem key={id} value={id} className="px-2 whitespace-normal">
                  {ts(`screen.${id}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="m-0 type-small text-ink-2">{ts('screenHelp')}</p>
          </SetupRow>

          <SetupRow title={t('burn')}>
            <div>
              <div role="img" aria-label={ts('burnLabel', night)} className="flex gap-1">
                <i className="h-10 grow-6 bg-well inset-ring-[1.5px] inset-ring-edge" />
                <i className="h-10 grow-16 bg-sun inset-ring-[1.5px] inset-ring-edge" />
                <i className="h-10 grow-2 bg-well inset-ring-[1.5px] inset-ring-edge" />
              </div>
              <div aria-hidden="true" className="mt-2 mb-4 flex justify-between gap-1 type-small">
                <span className="w-1/4">40%</span>
                <span className="flex-1">
                  <b className="font-semibold">{night.to}</b> {ts('bright')}
                </span>
                <b className="font-semibold">{night.from}</b>
              </div>
              <p className="m-0 max-w-[68ch]">{ts('burn', night)}</p>
            </div>
          </SetupRow>

          <div className="grid gap-3 border-t border-line pt-7 min-[600px]:justify-items-start min-[1000px]:ps-62">
            <Button type="button" size="lg" className="w-full min-[600px]:w-auto" onClick={start}>
              <Maximize aria-hidden="true" />
              {ts('start')}
            </Button>
            <p className="m-0 max-w-[68ch]">{ts('startHelp')}</p>
          </div>
        </form>
      </section>

      <Section id="kiosk-before" h={ts('before.title')}>
        <Steps
          items={(['power', 'address', 'hold'] as const).map((key) => ({
            title: ts(`before.${key}.title`),
            body: ts(`before.${key}.body`),
          }))}
        />
      </Section>

      {running
        ? createPortal(
            <div className="fixed inset-0 z-(--z-dialog)">
              <KioskScreen
                config={shown}
                view={view}
                shift={shift}
                asleep={asleep}
                dim={nightDim(now)}
                fmt={fmt}
                onLeave={leave}
                onSetup={change}
                fill
              />
            </div>,
            document.body,
          )
        : null}
    </Page>
  );
}
