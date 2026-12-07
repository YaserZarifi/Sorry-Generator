import { lateness, type Lateness, type StyleId } from './constants';

export type Pools = Record<string, any>;
export type ApologyInput = { name?: string; fallbackName?: string; message?: string; level: Lateness; style: StyleId; direction?: 'ltr' | 'rtl' };
export type PickMemory = Record<string, string>;

export function latenessScore(level: Lateness): number {
  return lateness.indexOf(level);
}

function choose(pool: string[], key: string, previous: PickMemory, random: () => number): string {
  const options = pool.length > 1 ? pool.filter((item) => item !== previous[key]) : pool;
  const picked = options[Math.min(options.length - 1, Math.floor(random() * options.length))] ?? '';
  previous[key] = picked;
  return picked;
}

function cleanSnippet(message: string): string {
  const normalized = message.replace(/\s+/g, ' ').trim();
  return [...normalized].slice(0, 60).join('');
}

function fill(line: string, values: Record<string, string>): string {
  return line.replace(/\{(name|snippet)\}/g, (_, key: string) => values[key] ?? '').replace(/\s{2,}/g, ' ').trim();
}

export function generateApology(
  pools: Pools,
  input: ApologyInput,
  previous: PickMemory = {},
  random: () => number = Math.random,
): { text: string; picks: PickMemory } {
  const set = { ...(pools.styles?.[input.style] ?? pools[input.style]) };
  const memory = { ...previous };
  const latePool = set.late?.[input.level] ?? pools.lateness?.[input.level] ?? [];
  const cleanMessage = cleanSnippet(input.message ?? '');
  const values = {
    name: input.name?.trim() || input.fallbackName || 'friend',
    snippet: cleanMessage && input.direction === 'rtl' ? `\u2068${cleanMessage}\u2069` : cleanMessage,
  };
  const opening = choose(set.open ?? [], `${input.style}.open`, memory, random);
  const excusePool = values.snippet && pools.quote ? [pools.quote] : (set.excuse ?? []);
  const excuse = choose(excusePool, values.snippet && pools.quote ? 'quote' : `${input.style}.excuse`, memory, random);
  const late = choose(latePool, `late.${input.level}`, memory, random);
  const peak = choose(set.peak ?? [], `${input.style}.peak`, memory, random);
  const close = choose(set.close ?? [], `${input.style}.close`, memory, random);
  const sentenceValues = { name: values.name || '', snippet: values.snippet };
  const selected = [opening, excuse, late, peak, close]
    .map((line) => fill(line, sentenceValues))
    .filter(Boolean);
  return { text: selected.join(' '), picks: memory };
}
