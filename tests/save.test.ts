import { it, expect } from 'vitest';
import { exportCode, importCode, fresh } from '../src/ui/save';

it('záložní kód obnoví postup i s diakritikou', () => {
  const s = fresh();
  s.unlocked = 12;
  s.best['žluťoučký'] = { score: 5, time: 1 };
  expect(importCode(exportCode(s))).toEqual(s);
});

it('neplatný kód se odmítne', () => {
  expect(importCode('nesmysl')).toBeNull();
});
