// Guitar practice session: the key of the day, its notes and chords, the tempo ladder, the streak.
// Tests: _tests/practice.test.mjs (just test).
const Practice = (() => {
  const STEPS = [0, 2, 4, 5, 7, 9, 11];
  const LETTERS = 'CDEFGAB';
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const CYCLE = ['C', 'F', 'B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'B', 'E', 'A', 'D', 'G'];   // cycle of 4ths
  const QUALITY = ['', 'm', 'm', '', '', 'm', '°'];
  const SUBS = [{ name: '8ths', perBeat: 2 }, { name: 'triplets', perBeat: 3 }, { name: '16ths', perBeat: 4 }];
  const FIRST_BPM = 60, TOP_BPM = 100, BPM_STEP = 4;
  const LIMITS = [
    'Three notes only: degrees 1, 2 and 3. Change the rhythm, not the notes.',
    'One string only: the B string. Move along the string between the scale notes.',
    'Pattern 1 only, on two adjacent strings. Stop each phrase on degree 1, 3 or 5.',
    'Question and answer: play a short phrase, rest, then answer it. End the answer on degree 1.',
    'Sing, then find: sing a short phrase over the drone, then find it on the guitar.',
  ];

  const pitchClass = (name) =>
    (NATURAL[LETTERS.indexOf(name[0])] + (name[1] === '♭' ? -1 : name[1] === '♯' ? 1 : 0) + 12) % 12;

  // The seven notes of the major scale, one letter each.
  const scale = (key) => {
    const first = LETTERS.indexOf(key[0]), pc = pitchClass(key);
    return STEPS.map((step, i) => {
      const letter = (first + i) % 7;
      const accidental = ((pc + step - NATURAL[letter] + 18) % 12) - 6;
      return LETTERS[letter] + { '-1': '♭', 0: '', 1: '♯' }[accidental];
    });
  };

  const chords = (key) => scale(key).map((note, i) => note + QUALITY[i]);

  // The three notes of each chord of the key: a scale note, then each second note above it.
  const triads = (key) => {
    const notes = scale(key);
    return notes.map((_, i) => [0, 2, 4].map((step) => notes[(i + step) % 7]));
  };

  // Local calendar day as a whole number.
  const dayNumber = (date) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  const keyOfDay = (day) => CYCLE[((day % 12) + 12) % 12];
  const limitOfDay = (day) => LIMITS[((day % LIMITS.length) + LIMITS.length) % LIMITS.length];

  // After a clean run: 4 bpm faster. Above the top tempo: the next subdivision, from the first tempo.
  const nextLevel = (level, clean) => {
    if (!clean) return level;
    const bpm = level.bpm + BPM_STEP;
    if (bpm <= TOP_BPM || level.sub === SUBS.length - 1) return { sub: level.sub, bpm };
    return { sub: level.sub + 1, bpm: FIRST_BPM };
  };

  const plan = (minutes) => (minutes >= 20
    ? [{ id: 'key', minutes: 2 }, { id: 'chain', minutes: 8 }, { id: 'improvise', minutes: 5 }, { id: 'song', minutes: 5 }]
    : [{ id: 'chain', minutes: 3 }, { id: 'improvise', minutes: 2 }]);

  // Consecutive days with a session. A day without a session breaks the streak; today can still be open.
  const streak = (days, today) => {
    const done = new Set(days);
    let day = done.has(today) ? today : today - 1, count = 0;
    while (done.has(day)) { count++; day--; }
    return count;
  };

  // Frequency of the tonic between E2 and D♯3 (the range of the low strings), for the drone.
  const droneHz = (key) => {
    const midi = 36 + pitchClass(key) + (pitchClass(key) < 4 ? 12 : 0);
    return 440 * 2 ** ((midi - 69) / 12);
  };

  return { CYCLE, SUBS, FIRST_BPM, pitchClass, scale, chords, triads, dayNumber, keyOfDay, limitOfDay, nextLevel, plan, streak, droneHz };
})();
