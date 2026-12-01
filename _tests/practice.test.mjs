// Run: just test
// Oracles: the key signatures, the diatonic chords of a major key and the cycle of 4ths (music theory),
// and streak cases counted by hand. None comes from the page code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../assets/js/mike/practice.js', import.meta.url), 'utf8');
const P = new Function(`${src}; return Practice;`)();

const SCALES = {
  'C': 'C D E F G A B',
  'F': 'F G A B♭ C D E',
  'B♭': 'B♭ C D E♭ F G A',
  'E♭': 'E♭ F G A♭ B♭ C D',
  'A♭': 'A♭ B♭ C D♭ E♭ F G',
  'D♭': 'D♭ E♭ F G♭ A♭ B♭ C',
  'G♭': 'G♭ A♭ B♭ C♭ D♭ E♭ F',
  'B': 'B C♯ D♯ E F♯ G♯ A♯',
  'E': 'E F♯ G♯ A B C♯ D♯',
  'A': 'A B C♯ D E F♯ G♯',
  'D': 'D E F♯ G A B C♯',
  'G': 'G A B C D E F♯',
};

for (const [key, notes] of Object.entries(SCALES)) {
  test(`${key} major has the notes ${notes}`, () => {
    assert.equal(P.scale(key).join(' '), notes);
  });
}

test('the chords of C major and of A major', () => {
  assert.equal(P.chords('C').join(' '), 'C Dm Em F G Am B°');
  assert.equal(P.chords('A').join(' '), 'A Bm C♯m D E F♯m G♯°');
});

test('the notes of the chords of C major, and the V chord of A major', () => {
  assert.deepEqual(P.triads('C').map((t) => t.join(' ')),
    ['C E G', 'D F A', 'E G B', 'F A C', 'G B D', 'A C E', 'B D F']);
  assert.equal(P.triads('A')[4].join(' '), 'E G♯ B');
});

test('the keys of consecutive days go up a perfect 4th and cover the 12 keys', () => {
  const keys = Array.from({ length: 12 }, (_, i) => P.keyOfDay(100 + i));
  assert.equal(new Set(keys).size, 12);
  assert.deepEqual([...new Set(keys)].sort(), Object.keys(SCALES).sort());
  for (let i = 0; i < 12; i++) {
    assert.equal((P.pitchClass(P.keyOfDay(101 + i)) - P.pitchClass(keys[i]) + 12) % 12, 5);
  }
});

test('the day number changes at local midnight', () => {
  const late = new Date(2026, 10, 23, 23, 59), early = new Date(2026, 10, 24, 0, 1);
  assert.equal(P.dayNumber(early) - P.dayNumber(late), 1);
  assert.equal(P.dayNumber(new Date(2026, 10, 23, 0, 1)), P.dayNumber(late));
});

test('streak', () => {
  assert.equal(P.streak([], 10), 0);
  assert.equal(P.streak([10], 10), 1);
  assert.equal(P.streak([7, 8, 9], 10), 3);       // today is still open
  assert.equal(P.streak([7, 8, 9, 10], 10), 4);
  assert.equal(P.streak([6, 7, 8], 10), 0);       // yesterday was missed
  assert.equal(P.streak([5, 7, 8, 9, 9], 10), 3); // a gap, and two sessions on one day
});

test('tempo ladder', () => {
  assert.deepEqual(P.nextLevel({ sub: 0, bpm: 60 }, false), { sub: 0, bpm: 60 });
  assert.deepEqual(P.nextLevel({ sub: 0, bpm: 60 }, true), { sub: 0, bpm: 64 });
  assert.deepEqual(P.nextLevel({ sub: 0, bpm: 96 }, true), { sub: 0, bpm: 100 });
  assert.deepEqual(P.nextLevel({ sub: 0, bpm: 100 }, true), { sub: 1, bpm: 60 });
  assert.deepEqual(P.nextLevel({ sub: 2, bpm: 100 }, true), { sub: 2, bpm: 104 });
});

test('the blocks of a plan fill the session', () => {
  for (const minutes of [5, 20]) {
    assert.equal(P.plan(minutes).reduce((sum, block) => sum + block.minutes, 0), minutes);
  }
});

test('the drone of A is A2 (110 Hz), of C is C3 and of E is E2', () => {
  assert.ok(Math.abs(P.droneHz('E') - 82.41) < 0.01);
  assert.ok(Math.abs(P.droneHz('D♯'.replace('D♯', 'E♭')) - 155.56) < 0.01);
  assert.ok(Math.abs(P.droneHz('A') - 110) < 0.01);
  assert.ok(Math.abs(P.droneHz('C') - 130.81) < 0.01);
});
