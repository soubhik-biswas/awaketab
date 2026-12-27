import type { CSSProperties } from 'react';
import { moves, Status } from '../change';
import { EndLine, type IDrawProps } from '../kit';
import { CARD_H, CARD_W, FLIP_CSS, FlipCard, LEAVES } from './flip-cards';

const GAP = 14;
const DOT = 8;
const LEFT = (360 - CARD_W * 2 - GAP) / 2;

// A hollow dot is the shape of "not awake", so the colon never says it by colour alone.
const dot = (accent: string, hollow: boolean): CSSProperties => ({
  display: 'block',
  width: DOT,
  height: DOT,
  borderRadius: '50%',
  background: hollow ? 'transparent' : accent,
  boxShadow: hollow ? `inset 0 0 0 2px ${accent}` : undefined,
});

// Two monumental split-flap cards with a real hinge gap. The flaps still to fall lie in a pile under each card, so
// the pile thins as the session runs.
export default function Flip({ m }: IDrawProps) {
  const { accent } = m;
  const flap = moves(m);
  // With no end the cards wait at zero, where the count up starts.
  const open = m.indef && m.st === 'idle';
  const pile = m.indef ? LEAVES : Math.ceil(m.ringFrac * LEAVES);
  return (
    <>
      <style>{FLIP_CSS}</style>
      <div
        style={{
          position: 'absolute',
          left: LEFT,
          // Thumbnails drop the labels, so the cards alone sit in the middle.
          top: m.compact ? 42 : 16,
          width: CARD_W * 2 + GAP,
          height: CARD_H,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <FlipCard value={open ? '00' : m.ga} unit={m.h > 0 ? 'HR' : 'MIN'} pile={pile} flap={flap} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
          <span className="afx-breath" style={dot(accent, m.hollow)} />
          <span className="afx-breath" style={dot(accent, m.hollow)} />
        </div>
        <FlipCard value={open ? '00' : m.gb} unit={m.h > 0 ? 'MIN' : 'SEC'} pile={pile} flap={flap} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 258,
          width: 360,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
          lineHeight: 1.2,
        }}
      >
        <Status m={m} />
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
