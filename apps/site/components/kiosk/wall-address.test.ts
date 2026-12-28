import { describe, expect, it } from 'vitest';
import { kioskQuery, parseKioskQuery } from '@/lib/surfaces/kiosk';

const defaults = { kicker: 'Reception', msg: 'Please take a seat.', line: 'We’ll call your name.' };

describe('wall mode address', () => {
  it('shows the sample texts on a first visit only', () => {
    expect(parseKioskQuery('', defaults)).toMatchObject(defaults);
    expect(parseKioskQuery('?utm_source=x', defaults)).toMatchObject(defaults);
    expect(parseKioskQuery('?face=bold&kiosk=1', defaults)).toMatchObject({ kicker: '', msg: '', line: '' });
  });

  it('keeps every text, an empty one too', () => {
    const cfg = { ...parseKioskQuery('', defaults), kicker: '', msg: 'Back at 2:00 PM' };
    expect(parseKioskQuery(`?${kioskQuery(cfg, defaults)}`, defaults)).toEqual(cfg);
  });

  it('takes the three themes and falls back to OLED black', () => {
    expect(parseKioskQuery('?screen=light', defaults).screen).toBe('light');
    expect(parseKioskQuery('?screen=dark', defaults).screen).toBe('dark');
    expect(parseKioskQuery('?screen=pink', defaults).screen).toBe('oled');
  });
});
