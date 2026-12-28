// Case and accents never decide a match.
const fold = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase();

export function matches(query: string, text: string): boolean {
  const hay = fold(text);
  return fold(query)
    .split(/\s+/u)
    .every((word) => hay.includes(word));
}

let carried = '';

// Words typed in Settings go along to Search and commands.
export function carryQuery(query: string) {
  carried = query;
}

export const carriedQuery = (): string => carried;
