// A 5 × 7 dot font, one string of five cells per row.
export const DOT_FONT: Readonly<Record<string, readonly string[]>> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['01110', '10001', '00001', '00110', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
};

export const DOT_ROWS = 7;
export const DOT_COLS = 5;

// Where each character of a reading starts, in cells: figures are five wide, a colon one, with one between them.
export function dotLayout(text: string): { cols: number; cells: readonly { ch: string; x: number; back: number }[] } {
  let x = 0;
  const cells = Array.from(text).map((ch, i) => {
    const at = x;
    x += (ch === ':' ? 1 : DOT_COLS) + 1;
    return { ch, x: at, back: text.length - i };
  });
  return { cols: x - 1, cells };
}
