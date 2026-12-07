import { describe, expect, it } from 'vitest';
import en from '../src/content/en.json';
import ar from '../src/content/ar.json';
import de from '../src/content/de.json';
import es from '../src/content/es.json';
import fa from '../src/content/fa.json';
import fr from '../src/content/fr.json';
import hi from '../src/content/hi.json';
import itLocale from '../src/content/it.json';
import prs from '../src/content/prs.json';
import pt from '../src/content/pt.json';
import ru from '../src/content/ru.json';
import zh from '../src/content/zh.json';
import { generateApology, latenessScore } from '../src/generator';

describe('apology generator', () => {
  it('cleans optional placeholders and safely trims a quoted snippet', () => {
    const result = generateApology(en, { style: 'knight', level: 'week', message: `  ${'A'.repeat(72)}  ` }, {}, () => 0);
    expect(result.text).not.toMatch(/\{(?:name|snippet)\}/);
    expect(result.text).toContain('A'.repeat(60));
    expect(result.text).not.toContain('A'.repeat(61));
  });

  it('does not select the same item twice in a row from the same pool', () => {
    const first = generateApology(en, { style: 'pirate', level: 'day' }, {}, () => 0);
    const second = generateApology(en, { style: 'pirate', level: 'day' }, first.picks, () => 0);
    expect(second.picks['pirate.open']).not.toBe(first.picks['pirate.open']);
    expect(second.picks['pirate.excuse']).not.toBe(first.picks['pirate.excuse']);
    expect(second.picks['late.day']).not.toBe(first.picks['late.day']);
  });

  it('orders lateness levels from a few hours to lost count', () => {
    expect(latenessScore('hours')).toBeLessThan(latenessScore('day'));
    expect(latenessScore('day')).toBeLessThan(latenessScore('week'));
    expect(latenessScore('week')).toBeLessThan(latenessScore('month'));
    expect(latenessScore('month')).toBeLessThan(latenessScore('year'));
    expect(latenessScore('year')).toBeLessThan(latenessScore('lost'));
  });

  it('has enough localized pool combinations for at least thirty different results', () => {
    const catalogs = { en, fa, prs, ru, es, de, ar, pt, fr, zh, hi, it: itLocale };
    for (const [language, catalog] of Object.entries(catalogs)) {
      const distinct = new Set<string>();
      for (let seed = 0; seed < 50; seed++) {
        const indexes = [seed % 4, Math.floor(seed / 4) % 4, Math.floor(seed / 16) % 4, Math.floor(seed / 64) % 4, Math.floor(seed / 256) % 4];
        let cursor = 0;
        const random = () => ((indexes[cursor++] ?? 0) + 0.1) / 4;
        distinct.add(generateApology(catalog, { style: 'grandmother', level: 'month' }, {}, random).text);
      }
      expect(distinct.size, language).toBeGreaterThanOrEqual(30);
    }
  });
});
