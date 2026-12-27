import { Fragment } from 'react';
import { fitSize, moves, Reel, Status } from '../change';
import { column, EndLine, type IDrawProps } from '../kit';

// Every figure is its own wheel and turns only as far as it has to, behind a launch-clock T.
export default function DigitRoll({ m }: IDrawProps) {
  const on = moves(m);
  const open = m.digits === '∞';
  const text = open ? '00:00' : m.digits;
  const chars = Array.from(text);
  const fs = fitSize(text, 92, 262);
  const w = Math.round(fs * 0.6);
  return (
    <div style={column(20)}>
      <Status m={m} />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          fontSize: fs,
          fontWeight: 700,
          lineHeight: 1,
          letterSpacing: '-0.04em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span style={{ color: m.accent, fontSize: Math.round(fs * 0.62), marginRight: 8, whiteSpace: 'nowrap' }}>
          {m.indef ? 'T+' : 'T−'}
        </span>
        {chars.map((ch, i) => {
          const back = chars.length - i;
          if (ch === ':')
            return (
              <Fragment key={back}>
                <span style={{ color: m.t.ink2, margin: '0 1px' }}>:</span>
              </Fragment>
            );
          // The tens of minutes and seconds run to five.
          const tens = back === 2 || back === 5;
          return (
            <Reel
              key={back}
              d={Number(ch)}
              mod={tens ? 6 : 10}
              on={on}
              w={w}
              h={Math.round(fs * 1.16)}
              pitch={Math.round(fs * 1.16)}
              fs={fs}
              ms={700}
            />
          );
        })}
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
