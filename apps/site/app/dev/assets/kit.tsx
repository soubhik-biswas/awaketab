'use client';

import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { Mark } from '@/components/brand/mark';
import { WindowLight } from '@/components/daylight/window-light';
import { Face } from '@/components/face';
import { VibeScene } from '@/components/tool/vibe-scene';
import type { TVibe } from '@/lib/tool/settings';

export type TTone = 'dark' | 'light';

// The session every face shows: 38:12 left at 11:03:48 AM, ending at 11:42 AM; a ready face shows the full hour.
const RUN = { state: 'running', remain: 2292, total: 3600, nowSec: 39_828, motion: 'off' } as const;
export const READY = { state: 'idle', remain: 3600, total: 3600, nowSec: 39_828, motion: 'off' } as const;

// Ring-style faces draw a 292 px dial plate on the 360 artboard; card faces a 332 px card. Both centre on (180, 155).
export const dial = (d: number) => Math.round((d * 360) / 292);
export const cardOf = (w: number) => Math.round((w * 360) / 332);

export function FaceAt({
  cx,
  cy,
  size,
  ...face
}: ComponentProps<typeof Face> & { cx: number; cy: number; size: number }) {
  return (
    <div style={{ position: 'absolute', left: cx - size / 2, top: cy - (size * 155) / 360 }}>
      <Face bare {...RUN} {...face} size={size} />
    </div>
  );
}

// The wall with window light on it. `p` is where the light begins, as a share of the width; `plain` leaves the
// upright bars out, so none runs through a centred headline.
export function Backdrop({ p, plain = false }: { p: number; plain?: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(100deg,var(--wall),var(--wall-hi))]">
      <WindowLight
        p={p}
        className={plain ? '[--light-bar:0px] [--light-pane:4000px]' : '[--light-bar:26px] [--light-pane:230px]'}
      />
    </div>
  );
}

interface ITextProps {
  x?: number;
  y: number;
  center?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

// One line of text placed by the centre of its line box, as the inventory measures it.
export function Text({ x = 0, y, center = false, className, style, children }: ITextProps) {
  return (
    <div
      className={className}
      style={{
        position: 'absolute',
        top: y,
        transform: 'translateY(-50%)',
        lineHeight: 1.15,
        whiteSpace: 'nowrap',
        ...(center ? { left: 0, right: 0, textAlign: 'center' } : { left: x }),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ size, ...p }: Omit<ITextProps, 'className'> & { size: number }) {
  return <Text {...p} className="text-ink-2" style={{ fontSize: size, fontWeight: 500, ...p.style }} />;
}

export function Headline({ size, ...p }: Omit<ITextProps, 'className'> & { size: number }) {
  return (
    <Text
      {...p}
      className="text-ink"
      style={{ fontSize: size, fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.05, ...p.style }}
    />
  );
}

function Footer({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <Text x={x} y={y} className="text-ink-2" style={{ fontSize: 21, fontWeight: 500 }}>
      {children}
      <span style={{ margin: '0 10px' }}>·</span>
      <span className="text-ink">awaketab.com</span>
    </Text>
  );
}

export function Logo({
  tone,
  x = 0,
  y,
  size,
  center = false,
}: {
  tone: TTone;
  x?: number;
  y: number;
  size: number;
  center?: boolean;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        transform: 'translateY(-50%)',
        display: 'flex',
        ...(center ? { left: 0, right: 0, justifyContent: 'center' } : { left: x }),
      }}
    >
      <Mark lockup="horizontal" tone={tone} size={size} />
    </div>
  );
}

// The OG split: logo, eyebrow, a two-line headline and the footer on the left; the art is the caller's.
export function OgText({
  tone,
  eyebrow,
  line1,
  line2,
  footer,
}: {
  tone: TTone;
  eyebrow: string;
  line1: ReactNode;
  line2: ReactNode;
  footer: string;
}) {
  return (
    <>
      <Backdrop p={0.5} />
      <Logo tone={tone} x={76} y={80} size={32} />
      <Eyebrow x={74} y={180} size={21}>
        {eyebrow}
      </Eyebrow>
      <Headline x={72} y={242} size={68}>
        {line1}
      </Headline>
      <Headline x={72} y={310} size={68}>
        {line2}
      </Headline>
      <Footer x={72} y={558}>
        {footer}
      </Footer>
    </>
  );
}

// The centred header of the Product Hunt and Chrome Web Store templates.
export function CentredHeader({
  eyebrow,
  eyebrowY,
  headline,
  headlineY,
  size = 52,
}: {
  eyebrow: string;
  eyebrowY: number;
  headline: ReactNode;
  headlineY: number;
  size?: number;
}) {
  return (
    <>
      <Backdrop p={0.08} plain />
      <Eyebrow center y={eyebrowY} size={19}>
        {eyebrow}
      </Eyebrow>
      <Headline center y={headlineY} size={size}>
        {headline}
      </Headline>
    </>
  );
}

interface IBrowserProps {
  x: number;
  y: number;
  w: number;
  tone: TTone;
  url?: string;
  urlW?: number;
  children: ReactNode;
}

// The browser window the tool screenshots sit in; the content area keeps the tool's 1440 × 900 shape.
export function BrowserFrame({ x, y, w, tone, url = 'awaketab.com', urlW = 114, children }: IBrowserProps) {
  const cw = w - 2;
  const ch = Math.round(cw / 1.6);
  return (
    <div
      className={`${tone} overflow-hidden rounded-panel border border-line bg-sheet text-ink shadow-e3`}
      style={{ position: 'absolute', left: x, top: y, width: w, height: ch + 42, boxSizing: 'border-box' }}
    >
      <div className="relative h-10 border-b border-line">
        {[22, 40, 58].map((cx) => (
          <span key={cx} className="absolute top-3.5 size-2.5 rounded-full bg-line" style={{ left: cx - 5 }} />
        ))}
        <span
          className="absolute top-2 left-1/2 flex h-6 -translate-x-1/2 items-center justify-center rounded-key bg-well text-[13px] text-ink-2"
          style={{ width: urlW }}
        >
          {url}
        </span>
      </div>
      <div
        style={{
          position: 'relative',
          width: cw,
          height: ch,
          overflow: 'hidden',
          borderRadius: '0 0 17px 17px',
        }}
      >
        {children}
      </div>
    </div>
  );
}

// The live tool, drawn at 1440 × 900 and scaled to the frame's content width; the coordinator sets its state.
export function ToolShot({ w }: { w: number }) {
  const cw = w - 2;
  return (
    <iframe
      data-tool
      src="/dev/tool?frame=1"
      title="AwakeTab"
      width={1440}
      height={900}
      style={{
        display: 'block',
        width: 1440,
        height: 900,
        border: 0,
        transform: `scale(${cw / 1440})`,
        transformOrigin: '0 0',
      }}
    />
  );
}

interface IVibeTileProps {
  vibe: TVibe;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fs: number;
  inset: number;
  children?: ReactNode;
}

export function VibeTile({ vibe, label, x, y, w, h, fs, inset, children }: IVibeTileProps) {
  return (
    <div
      className="absolute isolate overflow-hidden rounded-panel border border-edge bg-wall text-ink shadow-e2"
      style={{ left: x, top: y, width: w, height: h }}
    >
      <VibeScene vibe={vibe} />
      {children}
      <span
        className="absolute inset-x-0 bottom-0 bg-sheet font-semibold"
        style={{ padding: `${String(inset * 0.7)}px ${String(inset)}px`, fontSize: fs, lineHeight: 1.2 }}
      >
        {label}
      </span>
    </div>
  );
}

// The main button as a picture.
export function MainButton({ x, y, w, h, size, children }: IButtonProps) {
  return (
    <div
      className="absolute flex items-center justify-center gap-2.5 rounded-control bg-action font-semibold text-on-action shadow-e2"
      style={{ left: x, top: y, width: w, height: h, fontSize: size }}
    >
      {children}
    </div>
  );
}

interface IButtonProps {
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  children: ReactNode;
}
