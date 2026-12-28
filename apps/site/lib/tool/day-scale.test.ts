import { describe, expect, it } from 'vitest';
import {
  BASE_COMPACT,
  BASE_WIDE,
  dragMinutes,
  keyMinutes,
  lineLabels,
  scaleFor,
  textWidth,
  ticksFor,
  WEEK_MIN,
  wideRow,
} from './day-scale';

const NOW = new Date(2026, 8, 26, 11, 26).getTime();

describe('the scale of the line', () => {
  it('shows four and a half hours, or three on a phone', () => {
    expect(scaleFor(60, BASE_WIDE)).toBe(270);
    expect(scaleFor(120, BASE_COMPACT)).toBe(180);
  });

  it.each([
    [259, 270],
    [260, 750],
    [720, 750],
    [721, 1500],
    [1440, 1500],
    [1441, 4500],
    [4320, 4500],
    [4321, 10_800],
    [WEEK_MIN, 10_800],
  ])('%i minutes fit on %i', (min, total) => {
    expect(scaleFor(min, BASE_WIDE)).toBe(total);
  });
});

describe('dragging', () => {
  it('moves in steps of five minutes', () => {
    expect(dragMinutes(62, 270)).toBe(60);
    expect(dragMinutes(63, 270)).toBe(65);
    expect(dragMinutes(0, 270)).toBe(5);
  });

  it('stretches the line only after the finger lifts at the far end', () => {
    const last = dragMinutes(270, 270);
    expect(last).toBe(260);
    expect(scaleFor(last, BASE_WIDE)).toBe(750);
    expect(dragMinutes(10_800, 10_800)).toBe(WEEK_MIN);
  });
});

describe('the handle’s keys', () => {
  const cases: [string, number | null, number | null | undefined][] = [
    ['ArrowRight', 60, 65],
    ['ArrowRight', 62, 65],
    ['ArrowUp', 1, 5],
    ['ArrowLeft', 62, 60],
    ['ArrowLeft', 5, 1],
    ['ArrowDown', 60, 55],
    ['PageUp', 60, 120],
    ['PageDown', 90, 30],
    ['PageDown', 30, 1],
    ['ArrowRight', WEEK_MIN, WEEK_MIN],
    ['Home', 60, 1],
    ['End', 60, null],
    ['ArrowRight', null, null],
    ['ArrowLeft', null, 255],
    ['Tab', 60, undefined],
  ];
  it.each(cases)('%s from %s gives %s', (key, from, to) => {
    expect(keyMinutes(key, from, BASE_WIDE)).toBe(to);
  });
});

describe('the marks under the line', () => {
  it('stand on full hours, then further apart, then on midnights', () => {
    const hours = (total: number) => ticksFor(NOW, total).map((tick) => new Date(tick.at).getHours());
    expect(hours(270)).toEqual([12, 13, 14, 15]);
    expect(hours(750)).toEqual([12, 14, 16, 18, 20, 22]);
    expect(hours(10_800)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(ticksFor(NOW, 270)[0]?.x).toBeCloseTo(34 / 270);
  });

  const labels = (v: number | null, width: number, endText = '12:26 PM', total = 270) =>
    lineLabels({ now: NOW, total, v, width, nowText: 'Now', endText, lang: 'en', fmt: 12 });

  it('keep their words when there is room', () => {
    const got = labels(60 / 270, 1248);
    expect(got.end).toBe('center');
    expect(got.showNow).toBe(true);
    expect(got.ticks.map((tick) => tick.text)).toEqual(['12 PM', '1 PM', '2 PM', '3 PM']);
  });

  it('give way to the end time at both ends', () => {
    expect(labels(4 / 270, 1248, '11:30 AM')).toMatchObject({ end: 'start', showNow: false });
    expect(labels(0.96, 350)).toMatchObject({ end: 'end', showNow: true });
    expect(labels(null, 350, 'until you stop')).toEqual({ end: 'end', showNow: true, ticks: [] });
  });

  it('never touch each other', () => {
    for (const width of [280, 350, 520, 1248]) {
      for (let min = 5; min <= 255; min += 5) {
        let right = 0;
        for (const { x, text } of labels(min / 270, width).ticks) {
          if (!text) continue;
          const half = textWidth(text, 15) / 2;
          expect(x * width - half).toBeGreaterThanOrEqual(right);
          right = x * width + half;
        }
      }
    }
  });

  it('name the days on the longest line', () => {
    const got = labels(0.5, 1248, 'Wednesday, 30 September · 11:26 AM', 10_800);
    expect(got.ticks[0]?.text).toBe('Sun');
  });
});

describe('the desktop row', () => {
  const LENGTHS = [
    { min: 15, text: '15 min' },
    { min: 30, text: '30 min' },
    { min: 60, text: '1 hour' },
    { min: 120, text: '2 hours' },
  ];
  const row = (width: number) => wideRow(width, LENGTHS, 'No end', 'or type it');

  it('puts a length over its own place', () => {
    const hour = row(1248)?.lengths[2];
    expect(hour).toBeDefined();
    if (hour) expect(Math.abs(hour.left + hour.width / 2 - (60 / 270) * 1248)).toBeLessThanOrEqual(1);
  });

  it('never lets two parts overlap', () => {
    for (let width = 600; width <= 1700; width += 20) {
      const got = row(width);
      if (!got) continue;
      const parts = [...got.lengths, got.field];
      parts.slice(1).forEach((part, i) => {
        const prev = parts[i];
        // Places are rounded to whole pixels.
        if (prev) expect(part.left - (prev.left + prev.width)).toBeGreaterThanOrEqual(-1);
      });
      expect(got.field.left + got.field.width).toBeLessThan(width - got.endWidth);
    }
  });

  it('gives up in a narrow column', () => {
    expect(row(700)).toBeNull();
    expect(row(1008)).not.toBeNull();
  });
});
