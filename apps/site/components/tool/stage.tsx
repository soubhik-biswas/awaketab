'use client';

import { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { Face, toFaceId, type TFaceId } from '@/components/face';
import { loadFace } from '@/components/face/registry';
import { PRO_ENABLED } from '@/lib/features';
import { dayDate } from '@/lib/tool/clock';
import { STAGE_ID } from '@/lib/tool/stage-id';
import { cn } from '@/lib/utils';
import { isLive, type TWakeState } from '@/lib/wake';
import { Message } from './banner';
import { useGlance, useTick, useTickValue, type IGlance, type ITick, type TT } from './context';
import { NO_LINE, RunControls, RunLine, Why } from './dock';
import { LOW_H, LOW_W, roomFor } from './fit';
import { EASE } from './kit';
import { LengthLine, StartAct } from './set-controls';
import { Foot, Headline } from './shell';
import { FACE_STATE, pillText, StatusLine } from './status-pill';

const ProReminder = PRO_ENABLED
  ? dynamic(() => import('@/components/pro/reminder').then((mod) => mod.ProReminder), { ssr: false })
  : null;

const OUT = { opacity: 0, transition: { duration: 0.22, ease: EASE } };
// The clock crosses the wall with the light; for a panel or a message it moves with that.
const GLIDE = { layout: { duration: 1.2, ease: [0.35, 0, 0.1, 1] as const } };
const SHIFT = { layout: { duration: 0.38, ease: EASE } };

// The day line's desktop form needs this much width.
const WIDE_LINE = 880;

const READY: readonly TWakeState[] = ['idle', 'starting', 'ended'];
const WHY: readonly TWakeState[] = ['needsyou', 'blocked', 'unsupported'];

// Round faces on a plate may run past the edges of a phone: their corners are empty.
const ROUND: ReadonlySet<TFaceId> = new Set<TFaceId>([
  'ring',
  'analog',
  'luxe',
  'rings',
  'dive',
  'chrono',
  'pilot',
  'dots',
  'orbit',
  'disc',
  'skeleton',
  'waveform',
]);

// The words inside the face, for the state it is really in. English keeps the face's own words unless one would be
// wrong: a session that needs a tap is never "paused", and a clock that stands still names no end.
function faceLabels(g: IGlance, tt: TT, tick: ITick): { top?: string; end?: string } {
  const { st, tf, indef } = g;
  const en = g.lang === 'en';
  const until = g.until(tick.endsAt);
  const late = until !== g.time(tick.endsAt);
  const open = tf(st === 'idle' ? 't.end.indefIdle' : 't.end.indef');
  const untilEnd = tf('t.end.until', { time: until });
  if (st === 'paused') return { ...(en ? {} : { top: tf('t.top.paused') }), end: tt('clockStopped') };
  if (st === 'blocked' || st === 'unsupported')
    return { ...(en ? {} : { top: tf(`t.top.${FACE_STATE[st]}`) }), end: tt('notCounting') };
  if (st === 'ended')
    return en ? {} : { top: tf('t.top.up'), end: tf('t.end.ended', { time: g.time(g.endedAt ?? tick.now) }) };
  if (st === 'needsyou') return { top: tf('t.top.blocked'), end: indef ? open : untilEnd };
  if (en) {
    if (indef || !late) return {};
    return { end: st === 'idle' ? g.t('face.ends', { time: until }) : untilEnd };
  }
  if (st === 'idle') {
    const ends = g.t('face.ends', { time: until });
    return { top: g.t('face.ready'), end: indef ? open : late ? ends : `${g.dur(tick.remain)} · ${ends}` };
  }
  if (st === 'running' || st === 'fallback')
    return indef
      ? { top: tf('t.top.awakeFor'), end: open }
      : { top: g.t('face.left'), end: g.t('pill.awake', { time: until }) };
  return { top: tf(`t.top.${FACE_STATE[st]}`), end: indef ? open : untilEnd };
}

// What assistive technology reads on the face: its name, the state with its end time, and the time left in whole
// minutes, so the words change about once a minute and never every second.
function timerName(g: IGlance, tick: ITick): string {
  const { t, st, indef } = g;
  const parts = [t('face.aria', { face: g.faceName(g.face) }), pillText(g, tick)];
  if (st === 'idle') parts.push(indef ? t('set.noEndCap') : g.durLong(tick.remain));
  else if (!indef && isLive(st) && st !== 'paused')
    parts.push(t('tab.left', { t: g.durLong(Math.ceil(tick.remain / 60) * 60) }));
  return parts.join(', ');
}

function LiveFace({ face, px }: { face: TFaceId; px: number }) {
  const g = useGlance();
  const tt: TT = useTranslations('tool.daylight.timer');
  const tick = useTick();
  const { st } = g;
  const labels = faceLabels(g, tt, tick);
  return (
    <Face
      face={face}
      theme={g.faceTheme}
      state={FACE_STATE[st]}
      remain={tick.remain}
      total={Math.max(1, tick.span)}
      indef={g.indef}
      nowSec={tick.nowSec}
      size={px}
      bare
      fmt={g.fmt}
      lamp={g.pro.studio.lamp || undefined}
      needs={st === 'needsyou'}
      lblTop={labels.top}
      lblEnd={labels.end}
      lblCap={pillText(g, tick)}
      motion="auto"
    />
  );
}

// A new face comes in over the old one once its drawing is here, so the wall is never empty.
function Dial({ px }: { px: number }) {
  const g = useGlance();
  const name = useTickValue((tick) => timerName(g, tick));
  const want = toFaceId(g.face);
  const [shown, setShown] = useState({ face: want, changed: false });
  useEffect(() => {
    let alive = true;
    const put = () => {
      if (alive) setShown((s) => (s.face === want ? s : { face: want, changed: true }));
    };
    void loadFace(want).then(put, put);
    return () => {
      alive = false;
    };
  }, [want]);
  return (
    <div role="timer" aria-label={name} className="absolute inset-0">
      <AnimatePresence initial={false}>
        <m.div
          key={shown.face}
          aria-hidden="true"
          exit={OUT}
          className={cn('absolute inset-0', shown.changed && 'tm-fade')}
        >
          <LiveFace face={shown.face} px={px} />
        </m.div>
      </AnimatePresence>
    </div>
  );
}

function Words() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.timer');
  const now = useTickValue(
    (tick) => `${dayDate(tick.now, g.lang, true)}${g.lang === 'ja' || g.lang === 'zh' ? ' ' : ', '}${g.time(tick.now)}`,
  );
  if (g.st !== 'ended')
    return (
      <>
        <p>
          <time>{now}</time>
        </p>
        <Headline lang={g.lang} t={g.t} />
      </>
    );
  const last = g.history[0];
  const from = g.startedAt ?? last?.startedAt ?? 0;
  // The time the browser really held the lock, which a hidden tab makes shorter than the session.
  const sec = last && last.startedAt === g.startedAt ? last.awakeSec : g.total;
  return (
    <>
      <p>{t('upD', { dur: g.durLong(Math.max(60, Math.round(sec / 60) * 60)), time: g.time(from + g.offset) })}</p>
      <h1 className="tm-headline">{t('upH')}</h1>
    </>
  );
}

// The clock's drawn width, and where it stands: the closed blinds keep to that band, so none runs through small text.
function useClock(clock: RefObject<HTMLDivElement | null>, dial: RefObject<HTMLDivElement | null>, shape: string) {
  const [px, setPx] = useState(480);
  useLayoutEffect(() => {
    const box = clock.current;
    const face = dial.current;
    const frame = box?.closest<HTMLElement>('.tm-frame');
    if (!box || !face || !frame) return;
    const read = () => {
      if (face.offsetWidth > 0) setPx(face.offsetWidth);
      const top = box.getBoundingClientRect().top - frame.getBoundingClientRect().top;
      frame.style.setProperty('--veil-top', `${Math.round(top)}px`);
      frame.style.setProperty('--veil-bottom', `${Math.round(top + box.offsetHeight)}px`);
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    watch.observe(face);
    return () => watch.disconnect();
  }, [clock, dial, shape]);
  return px;
}

interface IMove {
  shape: string;
  ready: boolean;
  // The last change was a start or an end, not a panel or a message.
  turn: boolean;
  // Nothing fades in on the first drawing: the server's HTML already shows it.
  turned: boolean;
}

// The timer's page. Ready: words and button beside the clock, the day line under both. Running: the clock alone in the
// middle, the line and the controls under it. The clock is one element in both, so it glides between its two places.
// All sizes are in glance.css, by the room the page really has.
export const Stage = memo(function Stage() {
  const g = useGlance();
  const { st, W, H, panel, hidden } = g;
  const view = useRef<HTMLElement>(null);
  const clock = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const ready = READY.includes(st);
  const why = WHY.includes(st);
  const room = roomFor(panel, W, H);
  const low = H <= LOW_H && W >= LOW_W;
  const kind = g.banner;
  // Motion measures again only when one of these moves something.
  const shape = [ready, why, NO_LINE.includes(st), room.end, room.bottom, kind ?? ''].join(':');
  const [move, setMove] = useState<IMove>({ shape, ready, turn: false, turned: false });
  if (move.shape !== shape)
    setMove({ shape, ready, turn: move.ready !== ready, turned: move.turned || move.ready !== ready });
  const px = useClock(clock, dial, shape);
  const glide = move.turn ? GLIDE : SHIFT;
  const fade = move.turned && 'tm-fade';
  // When the session begins the controls come last, after the light and the clock are on their way.
  const soon = move.turn && !why ? 'tm-soon' : fade;

  // A pressed button that leaves with its state hands its focus to the stage, so the keys keep working.
  const act = ready ? 'ready' : why ? 'why' : 'run';
  const lastAct = useRef(act);
  useLayoutEffect(() => {
    if (lastAct.current === act) return;
    lastAct.current = act;
    const el = document.activeElement;
    if (el instanceof HTMLElement && el !== view.current && view.current?.contains(el))
      view.current.focus({ preventScroll: true });
  }, [act]);

  return (
    <main ref={view} id={STAGE_ID} tabIndex={-1} aria-label={g.t('stage.label')} className="tm-view">
      <div className="tm-in" data-told={kind ? '' : undefined}>
        {ready ? null : <Headline lang={g.lang} t={g.t} className="sr-only" />}
        <m.div layout="position" layoutDependency={shape} transition={glide} className="tm-say">
          <StatusLine />
        </m.div>
        <AnimatePresence initial={false} mode="popLayout">
          {ready ? (
            <m.div key={st === 'ended' ? 'up' : 'set'} exit={OUT} className={cn('tm-words tm-tuck', fade)}>
              <Words />
            </m.div>
          ) : null}
        </AnimatePresence>
        <AnimatePresence initial={false} mode="popLayout">
          {ready && kind ? (
            <m.div
              key={kind}
              exit={OUT}
              className={cn('tm-said tm-tuck', st === 'ended' && move.turned ? 'tm-late' : 'tm-fade')}
            >
              <Message kind={kind} />
            </m.div>
          ) : null}
        </AnimatePresence>
        <AnimatePresence initial={false} mode="popLayout">
          {ready ? (
            <m.div
              key="act"
              exit={OUT}
              className={cn('tm-act tm-tuck', st === 'ended' && move.turned ? 'tm-late' : fade)}
            >
              <StartAct />
            </m.div>
          ) : null}
        </AnimatePresence>
        <div ref={clock} className="tm-clock">
          <m.div
            ref={dial}
            layout
            layoutDependency={shape}
            transition={glide}
            data-round={ROUND.has(toFaceId(g.face)) ? '' : undefined}
            className="tm-dial"
          >
            <Dial px={px} />
          </m.div>
        </div>
        <AnimatePresence initial={false} mode="popLayout">
          {ready ? (
            <m.div key="day" exit={OUT} className={cn('tm-day tm-tuck', fade)}>
              <LengthLine compact={low || W - room.end < WIDE_LINE} />
            </m.div>
          ) : null}
        </AnimatePresence>
        {st === 'ended' && ProReminder ? (
          <div className="tm-pro tm-tuck">
            <ProReminder />
          </div>
        ) : null}
        {ready ? <Foot /> : null}
        <AnimatePresence initial={false} mode="popLayout">
          {!ready && !NO_LINE.includes(st) ? (
            <m.div
              key="line"
              layout="position"
              layoutDependency={shape}
              transition={glide}
              exit={OUT}
              className={cn('tm-line tm-tuck', soon)}
            >
              <RunLine />
            </m.div>
          ) : null}
        </AnimatePresence>
        <AnimatePresence initial={false} mode="popLayout">
          {!ready && kind ? (
            <m.div key={kind} exit={OUT} className="tm-said tm-tuck tm-fade">
              <Message kind={kind} />
            </m.div>
          ) : null}
        </AnimatePresence>
        <AnimatePresence initial={false} mode="popLayout">
          {ready ? null : (
            <m.div
              key={act}
              role="toolbar"
              aria-label={g.t('dock.label')}
              data-rests=""
              inert={hidden}
              exit={OUT}
              className={cn(why ? 'tm-why' : 'tm-run', 'tm-rests tm-tuck', soon)}
            >
              {why ? <Why /> : <RunControls />}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
});
